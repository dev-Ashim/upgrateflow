import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Loader2, Pencil, Plus, Power, Send, Trash2, Zap } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { fmtDateTime, relTime } from '../../utils/dates';
import { num } from '../../utils/format';
import { API_AUTH, API_CATEGORIES, API_STATUS, authSummary, blankApi, describeApiRequest, mappingSummary, renderBody, requestUrl } from '../../utils/apiIntegrations';
import ApiIntegrationDrawer from '../../components/api/ApiIntegrationDrawer';
import SendByApiDrawer from '../../components/transfers/SendByApiDrawer';
import { TestResult } from '../../components/webhooks/WebhookDrawer';
import DataTable from '../../components/table/DataTable';
import { BaseDrawer } from '../../components/drawers';
import { Confirm, Empty, KV, Kpi, Menu, PageHead, Pill, SearchBox, Segment, Sim } from '../../components/ui';

function ApiDetail({ api, onClose, onEdit, onSend }) {
  const { db, orgName, scoped, testApiIntegration } = useApp();
  const [test, setTest] = useState(null);
  const org = db.organizations.find(o => o.id === api.orgId);
  const sample = scoped.leads.find(l => l.orgId === api.orgId);
  const transfers = db.leadTransfers.filter(t => t.destination.type === 'api' && t.destination.id === api.id).slice(0, 5);
  const run = async () => { setTest('busy'); setTest(await testApiIntegration(api)); };
  return (
    <BaseDrawer size="lg" title={api.name} description={api.description || 'No description'} onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" style={{ marginRight: 'auto' }} disabled={test === 'busy'} onClick={run}>{test === 'busy' ? <Loader2 size={15} className="spin" /> : <Zap size={15} />}Test connection</button>
        <button className="btn btn-secondary" onClick={onEdit}><Pencil size={15} />Edit</button>
        <button className="btn btn-primary" disabled={api.status !== 'active'} onClick={onSend}><Send size={15} />Send leads</button>
      </>}>
      {test && test !== 'busy' ? <div style={{ marginBottom: 16 }}><TestResult result={test} request={describeApiRequest(api, renderBody(api.body, sample, org))} /></div> : null}
      <div className="sec"><h3>General</h3>
        <KV rows={[
          ['Integration ID', <span className="mono">{api.id}</span>],
          ['Organization', orgName(api.orgId)],
          ['Category', API_CATEGORIES[api.category]],
          ['Status', <Pill map={API_STATUS} value={api.status} />],
          ['Endpoint', <span className="mono">{api.method} {requestUrl(api)}</span>],
          ['Created', fmtDateTime(api.createdAt)],
          ['Last used', api.lastUsed ? fmtDateTime(api.lastUsed) : 'Never'],
          ['Transfers', `${num(api.totalTransfers)} successful, ${num(api.failedTransfers)} failed`],
        ]} />
      </div>
      <div className="sec"><h3>Authentication</h3>
        <KV rows={[['Type', API_AUTH[api.authType]], ['Credential', <span className="mono">{authSummary(api)}</span>]]} />
        <p className="muted small" style={{ marginTop: 8 }}>Saved credentials are never shown in full.</p>
      </div>
      <div className="sec"><h3>Headers</h3>
        {!api.headers.length ? <p className="muted small">No custom headers.</p> : <div className="chips">{api.headers.map(h => <span key={h.id} className="tag mono" style={{ opacity: h.enabled === false ? 0.5 : 1 }}>{h.key}: {/token|secret|key|auth/i.test(h.key) ? '••••••••' : h.value}{h.enabled === false ? ' (off)' : ''}</span>)}</div>}
      </div>
      <div className="sec"><h3>Field mapping</h3>
        <div className="tbl-wrap" style={{ border: '1px solid var(--border)', borderRadius: 8 }}><table className="tbl"><thead><tr><th>Destination field</th><th>UpgrateFlow value</th></tr></thead>
          <tbody>{mappingSummary(api.body).map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td>{v}</td></tr>)}</tbody></table></div>
      </div>
      <div className="sec"><h3>Body template</h3><pre className="code">{api.body}</pre></div>
      <div className="sec"><h3>Advanced</h3><KV rows={[['Timeout', `${api.timeout} seconds`], ['Retry attempts', api.retries], ['Notes', api.notes || '—']]} /></div>
      <div className="sec"><h3>Recent transfers</h3>
        {!transfers.length ? <p className="muted small">No transfers yet.</p> : transfers.map(t => <div key={t.id} className="li" style={{ padding: '8px 0' }}><span className="mono small">{t.id}</span><span className="grow muted small">{t.leadIds.length} leads · {relTime(t.at)}</span><span className={`pill t-${t.status === 'completed' ? 'success' : t.status === 'failed' ? 'error' : 'warning'}`}>{t.status.replace('_', ' ')}</span></div>)}
      </div>
    </BaseDrawer>
  );
}

export default function ApiIntegrations() {
  const { scoped, scope, can, setApiStatus, deleteApiIntegration, testApiIntegration, toast } = useApp();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [edit, setEdit] = useState(params.get('new') ? blankApi(scope) : null);
  const [view, setView] = useState(null);
  const [send, setSend] = useState(null);
  const [drop, setDrop] = useState(null);
  const [testing, setTesting] = useState(null);
  const may = p => can(p);
  const all = scoped.apiIntegrations;
  const rows = all.filter(a => status === 'all' || a.status === status);
  const viewing = all.find(a => a.id === view);
  const ok = all.reduce((s, a) => s + a.totalTransfers, 0);
  const bad = all.reduce((s, a) => s + a.failedTransfers, 0);

  const quickTest = async a => {
    setTesting(a.id);
    const r = await testApiIntegration(a);
    setTesting(null);
    toast(r.ok ? `${a.name}: connection successful (HTTP ${r.httpStatus}, simulated).` : `${a.name}: ${r.error}`, r.ok ? 'success' : 'error');
  };

  const columns = [
    { key: 'name', label: 'Integration name', render: a => <span className="stack" style={{ gap: 0 }}><span className="strong clip">{a.name}</span><span className="muted small">{API_CATEGORIES[a.category]}</span></span> },
    { key: 'url', label: 'Endpoint URL', render: a => <span className="mono small clip" title={a.url} style={{ display: 'block', maxWidth: 240 }}>{a.url}</span> },
    { key: 'method', label: 'HTTP method', render: a => <span className="tag mono">{a.method}</span> },
    { key: 'auth', label: 'Authentication', sortValue: a => API_AUTH[a.authType] },
    { key: 'status', label: 'Status', render: a => <Pill map={API_STATUS} value={a.status} /> },
    { key: 'lastUsed', label: 'Last used', sortValue: a => a.lastUsed || '', render: a => (a.lastUsed ? relTime(a.lastUsed) : 'Never') },
    { key: 'totalTransfers', label: 'Total transfers', className: 'r', render: a => <span>{num(a.totalTransfers)}{a.failedTransfers ? <span className="muted small"> / {num(a.failedTransfers)} failed</span> : null}</span> },
  ];

  const actions = a => (
    <div className="row" style={{ justifyContent: 'flex-end', gap: 2 }}>
      <button className="ibtn" aria-label={`Test ${a.name}`} title="Test" disabled={testing === a.id} onClick={() => quickTest(a)}>{testing === a.id ? <Loader2 size={16} className="spin" /> : <Zap size={16} />}</button>
      <Menu title={a.name} trigger={p => <button className="btn btn-secondary btn-sm" aria-label={`Actions for ${a.name}`} {...p}>Actions</button>}>{close => <>
        <button className="pop-item" onClick={() => { close(); setView(a.id); }}><Eye size={15} />View</button>
        {may('integrations.edit') ? <button className="pop-item" onClick={() => { close(); setEdit(a); }}><Pencil size={15} />Edit</button> : null}
        <button className="pop-item" onClick={() => { close(); quickTest(a); }}><Zap size={15} />Test connection</button>
        <button className="pop-item" disabled={a.status !== 'active'} onClick={() => { close(); setSend(a.id); }}><Send size={15} />Send leads</button>
        {may('integrations.edit') ? <button className="pop-item" onClick={() => { close(); setApiStatus(a.id, a.status === 'active' ? 'inactive' : 'active'); }}><Power size={15} />{a.status === 'active' ? 'Deactivate' : 'Activate'}</button> : null}
        {may('integrations.delete') ? <><hr /><button className="pop-item danger" onClick={() => { close(); setDrop(a); }}><Trash2 size={15} />Delete</button></> : null}
      </>}</Menu>
    </div>
  );

  return (
    <>
      <PageHead title="API integrations" text="Configure external APIs, then send leads to third-party CRMs, ERPs and custom software, by hand or through automation rules.">
        <Sim>Simulated requests</Sim>
        {may('integrations.edit') ? <button className="btn btn-primary" onClick={() => setEdit(blankApi(scope))}><Plus size={16} />New integration</button> : null}
      </PageHead>
      <div className="panel kpis" style={{ gridTemplateColumns: 'repeat(5, minmax(0,1fr))' }}>
        <Kpi label="Total integrations" value={num(all.length)} onClick={() => setStatus('all')} />
        <Kpi label="Active integrations" value={num(all.filter(a => a.status === 'active').length)} onClick={() => setStatus('active')} />
        <Kpi label="Inactive integrations" value={num(all.filter(a => a.status === 'inactive').length)} onClick={() => setStatus('inactive')} />
        <Kpi label="Successful transfers" value={num(ok)} />
        <Kpi label="Failed transfers" value={num(bad)} />
      </div>
      <section className="panel">
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search name, endpoint or method" />
          <Segment label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ['active', 'Active'], ['inactive', 'Inactive']]} />
        </div>
        <DataTable columns={columns} rows={rows} search={q} resetKey={status} noun="integrations" onRowClick={a => setView(a.id)} actions={actions}
          empty={<Empty title={all.length ? 'No integrations match' : 'No API integrations yet'} text={all.length ? 'Try another search or filter.' : 'Add the API of your CRM or ERP to send leads to it.'}>{!all.length && may('integrations.edit') ? <button className="btn btn-primary" onClick={() => setEdit(blankApi(scope))}><Plus size={16} />New integration</button> : null}</Empty>} />
      </section>
      {edit ? <ApiIntegrationDrawer key={edit.id || 'new'} api={edit} onClose={() => setEdit(null)} /> : null}
      {viewing ? <ApiDetail api={viewing} onClose={() => setView(null)} onEdit={() => { setView(null); setEdit(viewing); }} onSend={() => { setView(null); setSend(viewing.id); }} /> : null}
      {send ? <SendByApiDrawer integrationId={send} onClose={() => setSend(null)} /> : null}
      {drop ? <Confirm title={`Delete ${drop.name}?`} text="Leads can no longer be sent to it. Automation rules that use it will be paused. Transfer history is kept." action="Delete integration" onConfirm={() => deleteApiIntegration(drop.id)} onClose={() => setDrop(null)} /> : null}
    </>
  );
}
