import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, ListChecks, Loader2, MoreHorizontal, Pencil, Plus, Power, Send, Trash2, UserPlus, Webhook, Zap } from 'lucide-react';
import { DELIVERY_STATUS } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { fmtDate, fmtDateTime, relTime } from '../../utils/dates';
import { num, pct, plural } from '../../utils/format';
import { AUTH_TYPES, SOURCE_LABEL, WEBHOOK_STATUS, maskSecret } from '../../utils/webhooks';
import WebhookDrawer, { blankWebhook } from '../../components/webhooks/WebhookDrawer';
import { BaseDrawer } from '../../components/drawers';
import Switch from '../../components/common/Switch';
import { Confirm, Empty, KV, Kpi, Menu, PageHead, Panel, Pill, SearchBox, Select, Sim, SortTh, sortRows } from '../../components/ui';
import { Paged } from '../../components/table/DataTable';

export function webhookStats(hooks, logs) {
  const delivered = logs.filter(l => l.status === 'delivered').length;
  const failed = logs.filter(l => l.status === 'failed').length;
  return { total: hooks.length, active: hooks.filter(w => w.status === 'active').length, inactive: hooks.filter(w => w.status !== 'active').length, delivered, failed, rate: pct(delivered, delivered + failed) };
}

function WebhookView({ id, onClose, onEdit, onTest, onDelete }) {
  const { db, orgName, userName, deliverWebhook, scoped, updateWebhook, can, isSuper, toast } = useApp();
  const navigate = useNavigate();
  const w = db.webhooks.find(x => x.id === id);
  const [sending, setSending] = useState(false);
  if (!w) return null;
  const logs = db.webhookLogs.filter(l => l.webhookId === w.id);
  const s = webhookStats([w], logs);
  const mayEdit = isSuper || can('integrations.edit');
  const sendLatest = async () => {
    const lead = scoped.leads.find(l => l.orgId === w.orgId);
    if (!lead) return toast('There is no lead to send yet.', 'error');
    setSending(true);
    const ok = await deliverWebhook(w, [lead], 'manual');
    setSending(false);
    return toast(ok ? `${lead.name} delivered to ${w.name} (simulated).` : `Delivery to ${w.name} failed. See the delivery logs.`, ok ? 'success' : 'error');
  };
  const auth = w.authType === 'none' ? 'None' : w.authType === 'basic' ? `Basic, user ${w.auth.username}, password ${maskSecret()}` : `${AUTH_TYPES[w.authType]}${w.authType === 'api_key' ? ` in ${w.auth.headerName}` : ''}, ${w.auth.set ? maskSecret(w.auth.last4) : 'not set'}`;
  return (
    <BaseDrawer size="lg" title={w.name} description={w.description || 'No description'} onClose={onClose}
      footer={<>
        {(isSuper || can('integrations.delete')) ? <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={() => onDelete(w)}><Trash2 size={14} />Delete</button> : null}
        <button className="btn btn-secondary" onClick={() => onTest(w)}><Zap size={14} />Test</button>
        {mayEdit ? <button className="btn btn-secondary" disabled={sending || w.status !== 'active'} title={w.status !== 'active' ? 'Activate the webhook first' : undefined} onClick={sendLatest}>{sending ? <Loader2 size={14} className="spin" /> : <Send size={14} />}Send latest lead</button> : null}
        {mayEdit ? <button className="btn btn-primary" onClick={() => onEdit(w)}><Pencil size={14} />Edit</button> : null}
      </>}>
      <div className="sec">
        <div className="row wrap" style={{ marginBottom: 14 }}><Pill map={WEBHOOK_STATUS} value={w.status} />{w.autoDelivery ? <span className="tag">Auto delivery on</span> : <span className="tag">Manual only</span>}<Sim /></div>
        <KV rows={[
          ['Organization', orgName(w.orgId)], ['Endpoint', <span key="u" className="mono">{w.method} {w.url}</span>], ['Authentication', auth],
          ['Custom headers', w.headers.length ? w.headers.map(h => `${h.key}: ${/token|secret|key|auth/i.test(h.key) ? maskSecret() : h.value}`).join(', ') : 'None'],
          ['Timeout', `${w.timeout} seconds`], ['Retries', w.retries], ['Created', `${fmtDate(w.createdAt)} by ${w.createdBy ? userName(w.createdBy) : 'System'}`],
        ]} />
      </div>
      {mayEdit ? <div className="sec"><h3>Switches</h3>
        <div className="li" style={{ padding: '8px 0' }}><span className="grow">Active</span><Switch checked={w.status === 'active'} ariaLabel="Active" onChange={v => updateWebhook(w.id, { status: v ? 'active' : 'inactive' })} /></div>
        <div className="li" style={{ padding: '8px 0' }}><span className="grow">Auto delivery of new leads</span><Switch checked={w.autoDelivery} ariaLabel="Auto delivery" onChange={v => updateWebhook(w.id, { autoDelivery: v }, v ? 'Webhook auto delivery enabled' : 'Webhook auto delivery disabled')} /></div>
      </div> : null}
      <div className="sec"><h3>Deliveries</h3>
        <div className="panel kpis k4" style={{ marginBottom: 12 }}><Kpi label="Delivered" value={num(s.delivered)} /><Kpi label="Failed" value={num(s.failed)} /><Kpi label="Pending" value={num(logs.filter(l => l.status === 'pending').length)} /><Kpi label="Success rate" value={s.rate} /></div>
        {logs.slice(0, 5).map(l => <div key={l.id} className="li" style={{ padding: '8px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{l.leadName}</span><span className="muted small">{fmtDateTime(l.at)}{l.httpStatus ? `, HTTP ${l.httpStatus}` : ''}</span></span><Pill map={DELIVERY_STATUS} value={l.status} /></div>)}
        <button className="link" style={{ marginTop: 8 }} onClick={() => navigate(`${isSuper ? '/admin/webhooks' : '/webhook-logs'}?webhook=${w.id}`)}><ListChecks size={14} />View all delivery logs</button>
      </div>
      <div className="sec"><h3>Field mapping</h3>
        {w.mapping.map(m => <div key={m.id} className="row between small" style={{ padding: '4px 0', borderBottom: '1px solid var(--border)' }}><span className="mono">{m.source === 'custom' ? `"${m.value}"` : m.source}</span><span className="muted">{SOURCE_LABEL[m.source]}</span><span className="mono strong">{m.target}</span></div>)}
      </div>
    </BaseDrawer>
  );
}

/** Webhook table and drawers. global: every organization, for Super Admin monitoring. */
export function WebhookTable({ global = false }) {
  const { db, scope, scoped, orgName, updateWebhook, deleteWebhook, can, isSuper, toast } = useApp();
  const navigate = useNavigate();
  const hooks = global ? db.webhooks : scoped.webhooks;
  const logs = global ? db.webhookLogs : scoped.webhookLogs;
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [org, setOrg] = useState('all');
  const [sort, setSort] = useState({ key: 'createdAt', dir: 'desc' });
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null);
  const [drop, setDrop] = useState(null);
  const last = useMemo(() => Object.fromEntries(hooks.map(w => [w.id, logs.find(l => l.webhookId === w.id)])), [hooks, logs]);
  const rows = sortRows(hooks.filter(w => (status === 'all' || w.status === status) && (org === 'all' || w.orgId === org) && `${w.name} ${w.url}`.toLowerCase().includes(q.trim().toLowerCase())), sort, (r, k) => (k === 'org' ? orgName(r.orgId) : k === 'last' ? last[r.id]?.at ?? '' : r[k]));
  const may = p => isSuper || can(p);
  const toggle = w => { updateWebhook(w.id, { status: w.status === 'active' ? 'inactive' : 'active' }); toast(`${w.name} ${w.status === 'active' ? 'deactivated' : 'activated'}.`); };
  const logsPath = w => `${global ? '/admin/webhooks' : '/webhook-logs'}?webhook=${w.id}`;

  return (
    <>
      <section className="panel">
        <div className="filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search name or endpoint" />
          {global ? <Select label="Organization" value={org} onChange={setOrg} options={[['all', 'All organizations'], ...db.organizations.map(o => [o.id, o.name])]} /> : null}
          <Select label="Status" value={status} onChange={setStatus} options={[['all', 'All statuses'], ['active', 'Active'], ['inactive', 'Inactive']]} />
          <span className="muted small" style={{ marginLeft: 'auto' }}>{plural(rows.length, 'webhook')}</span>
        </div>
        {!rows.length ? <Empty icon={Webhook} title={hooks.length ? 'No webhooks match' : 'No webhooks yet'} text={hooks.length ? 'Try another search or filter.' : 'Create a webhook to send every new lead to your CRM automatically, with no CSV uploads.'}>
          {!hooks.length && !global && may('integrations.create') ? <button className="btn btn-primary" onClick={() => setEdit(blankWebhook(scope))}><Plus size={15} />Create webhook</button> : null}
        </Empty> : (
          <Paged rows={rows} noun="webhooks">{page => (<div className="tbl-wrap"><table className="tbl">
            <thead><tr>
              <SortTh k="name" sort={sort} onSort={setSort}>Webhook name</SortTh><th>Endpoint URL</th><SortTh k="authType" sort={sort} onSort={setSort}>Authentication</SortTh>
              {global ? <SortTh k="org" sort={sort} onSort={setSort}>Organization</SortTh> : null}<SortTh k="status" sort={sort} onSort={setSort}>Status</SortTh>
              <SortTh k="last" sort={sort} onSort={setSort}>Last delivery</SortTh><SortTh k="createdAt" sort={sort} onSort={setSort}>Created</SortTh><th className="r">Actions</th>
            </tr></thead>
            <tbody>{page.map(w => {
              const l = last[w.id];
              return (
                <tr key={w.id} className="click" onClick={() => setView(w.id)}>
                  <td><span className="stack" style={{ gap: 0 }}><span className="strong clip">{w.name}</span><span className="muted small">{w.autoDelivery ? 'Auto delivery' : 'Manual'}</span></span></td>
                  <td className="mono muted" title={w.url} style={{ maxWidth: 230 }}>{w.url.replace(/^https:\/\//, '')}</td>
                  <td>{AUTH_TYPES[w.authType]}</td>
                  {global ? <td>{orgName(w.orgId)}</td> : null}
                  <td><Pill map={WEBHOOK_STATUS} value={w.status} /></td>
                  <td>{l ? <span className="row"><Pill map={DELIVERY_STATUS} value={l.status} /><span className="muted small">{relTime(l.at)}</span></span> : <span className="muted">Never</span>}</td>
                  <td>{fmtDate(w.createdAt)}</td>
                  <td className="r" onClick={e => e.stopPropagation()} style={{ overflow: 'visible' }}>
                    <span className="row" style={{ justifyContent: 'flex-end', gap: 2 }}>
                      <button className="ibtn" aria-label={`View ${w.name}`} title="View" onClick={() => setView(w.id)}><Eye size={15} /></button>
                      {may('integrations.edit') ? <button className="ibtn" aria-label={`Edit ${w.name}`} title="Edit" onClick={() => setEdit({ hook: w, tab: 'config' })}><Pencil size={15} /></button> : null}
                      <Menu floating width={200} trigger={p => <button className="ibtn" aria-label={`More actions for ${w.name}`} {...p}><MoreHorizontal size={16} /></button>}>{close => <>
                        <button className="pop-item" onClick={() => { close(); setEdit({ hook: w, tab: 'test' }); }}><Zap size={15} />Test connection</button>
                        <button className="pop-item" onClick={() => { close(); navigate(logsPath(w)); }}><ListChecks size={15} />View delivery logs</button>
                        {may('integrations.edit') ? <button className="pop-item" onClick={() => { close(); toggle(w); }}><Power size={15} />{w.status === 'active' ? 'Deactivate' : 'Activate'}</button> : null}
                        {may('integrations.delete') ? <><hr /><button className="pop-item danger" onClick={() => { close(); setDrop(w); }}><Trash2 size={15} />Delete</button></> : null}
                      </>}</Menu>
                    </span>
                  </td>
                </tr>
              );
            })}</tbody>
          </table></div>)}</Paged>
        )}
      </section>
      {view ? <WebhookView id={view} onClose={() => setView(null)} onEdit={w => { setView(null); setEdit({ hook: w, tab: 'config' }); }} onTest={w => { setView(null); setEdit({ hook: w, tab: 'test' }); }} onDelete={w => { setView(null); setDrop(w); }} /> : null}
      {edit ? <WebhookDrawer webhook={edit.hook || edit} startTab={edit.tab || 'config'} onClose={() => setEdit(null)} /> : null}
      {drop ? <Confirm title={`Delete ${drop.name}?`} text="Leads will no longer be sent to this endpoint. Past delivery logs are kept for reference." action="Delete webhook" onConfirm={() => { deleteWebhook(drop.id); toast('Webhook deleted.'); }} onClose={() => setDrop(null)} /> : null}
    </>
  );
}

export default function Webhooks() {
  const { scoped, scope, activeOrg, features, can, createLead, toast, db } = useApp();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const s = webhookStats(scoped.webhooks, scoped.webhookLogs);
  const enabled = features.has('webhooks');
  const auto = scoped.webhooks.filter(w => w.status === 'active' && w.autoDelivery);
  const account = scoped.accounts.find(a => a.status === 'active') || scoped.accounts[0];
  const simulate = () => {
    if (!account) return toast('Connect an account first.', 'error');
    const lead = createLead({ account });
    return toast(auto.length ? `New lead ${lead.name} arrived. Sending to ${plural(auto.length, 'webhook')} (simulated).` : `New lead ${lead.name} arrived. No active auto-delivery webhook, so nothing was sent.`);
  };

  if (!enabled) {
    return <>
      <PageHead title="Webhook integrations" text="Send incoming leads to any CRM, ERP or software automatically." />
      <section className="panel" style={{ padding: 18 }}>
        <div className="upsell"><span className="lic t-info" style={{ width: 40, height: 40 }}><Webhook size={20} /></span><div className="grow"><h2 style={{ fontSize: 16 }}>Webhooks are not included in your plan</h2><p className="muted">{activeOrg.name} is on the {db.plans.find(p => p.id === db.subscriptions.find(x => x.orgId === scope)?.planId)?.name} plan. Upgrade to Growth or add the Advanced Webhooks add-on to send leads automatically.</p></div>
          {can('billing.view') ? <button className="btn btn-primary" onClick={() => navigate('/billing')}>See upgrade options</button> : <span className="muted small">Ask an organization owner to upgrade.</span>}</div>
      </section>
    </>;
  }

  return (
    <>
      <PageHead title="Webhook integrations" text={`Send ${activeOrg.name}’s new leads straight to your CRM or ERP. No CSV downloads, no manual uploads.`}>
        <button className="btn btn-secondary" onClick={() => navigate('/webhook-logs')}><ListChecks size={15} />Delivery logs</button>
        {can('leads.create') ? <button className="btn btn-secondary" onClick={simulate} title="Adds a demo lead, which triggers auto delivery"><UserPlus size={15} />Simulate incoming lead</button> : null}
        {can('integrations.create') ? <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={15} />Create webhook</button> : null}
      </PageHead>
      <div className="panel kpis">
        <Kpi label="Total webhooks" value={s.total} detail={activeOrg.name} />
        <Kpi label="Active webhooks" value={s.active} detail={`${auto.length} with auto delivery`} />
        <Kpi label="Inactive webhooks" value={s.inactive} detail="Not receiving leads" />
        <Kpi label="Successful deliveries" value={num(s.delivered)} detail="All time" onClick={() => navigate('/webhook-logs?status=delivered')} />
        <Kpi label="Failed deliveries" value={num(s.failed)} detail={s.failed ? <span className="down">Retry from the logs</span> : 'None'} onClick={() => navigate('/webhook-logs?status=failed')} />
        <Kpi label="Success rate" value={s.rate} detail="Delivered of settled" />
      </div>
      <WebhookTable />
      <div style={{ marginTop: 16 }}><Panel title="How automatic delivery works" text="Simulated in this prototype">
        <ol className="muted" style={{ paddingLeft: 18, lineHeight: 1.8, margin: 0 }}>
          <li>A new lead arrives from a connected account (or press “Simulate incoming lead”).</li>
          <li>Every <b>active</b> webhook of {activeOrg.name} with <b>auto delivery</b> on receives it. Leads of other organizations are never sent.</li>
          <li>The lead is converted with your field mapping and posted as JSON. Server errors and timeouts are retried automatically.</li>
          <li>Each attempt is recorded in the delivery logs, where failed deliveries can be retried by hand.</li>
        </ol>
      </Panel></div>
      {creating ? <WebhookDrawer webhook={blankWebhook(scope)} onClose={() => setCreating(false)} /> : null}
    </>
  );
}
