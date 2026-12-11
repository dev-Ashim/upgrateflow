import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Braces, CheckCircle2, Database, Loader2, Plus, RotateCw, Server, ShoppingBag, Webhook, XCircle, ArrowRight } from 'lucide-react';
import { DELIVERY_STATUS, PLATFORMS, PLATFORM_KEYS } from '../../config/brand';
import { AUTH_TYPES, INTEGRATION_TYPES, LEAD_FIELDS, defaultMapping } from '../../data/mockIntegrations';
import { useApp } from '../../context/useApp';
import { leadValue } from '../../utils/csv';
import { fmtDateTime } from '../../utils/dates';
import { num, plural, uid, validUrl } from '../../utils/format';
import PlatformAccounts from '../../components/integrations/PlatformAccounts';
import LeadFlow from '../../components/integrations/LeadFlow';
import Switch from '../../components/common/Switch';
import { Confirm, Empty, Field, Kpi, Overlay, PageHead, Panel, Pill, PlatformLogo, Segment, Select, Sim } from '../../components/ui';

const ICONS = { rest: Braces, webhook: Webhook, crm: Database, erp: Server, external: ShoppingBag };
const blank = type => ({ name: '', type, orgId: '', url: '', method: INTEGRATION_TYPES[type].method, auth: 'API key', enabled: true, accountIds: null, mapping: defaultMapping() });

function IntegrationForm({ item, onClose, onRemove }) {
  const { scope, saveIntegration, scoped, allLeads, orgName, toast, can } = useApp();
  const [f, setF] = useState({ ...item, orgId: item.orgId || scope });
  const [errors, setErrors] = useState({});
  const [test, setTest] = useState(null);
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setTest(null); };
  const accounts = scoped.accounts;
  const ids = f.accountIds;
  const flip = list => set('accountIds', list.every(id => ids.includes(id)) ? ids.filter(id => !list.includes(id)) : [...new Set([...ids, ...list])]);
  const on = f.mapping.filter(m => m.on);
  const sample = scoped.leads[0] || allLeads.find(l => l.orgId === scope) || { id: 'sample', name: 'Sample Lead', phone: '+91 50000 00000', email: 'sample@example.com', platform: 'facebook', accountName: '', orgId: scope, formName: '', campaign: '', date: new Date().toISOString(), status: 'new', interest: '', callTime: '', requirements: '' };
  const payload = Object.fromEntries(on.map(m => [m.target || m.field, leadValue(sample, m.field, orgName)]));
  const mapField = (field, part) => set('mapping', f.mapping.map(m => (m.field === field ? { ...m, ...part } : m)));

  const check = () => {
    const e = {};
    if (!f.name.trim()) e.name = 'Enter a name.';
    if (!validUrl(f.url)) e.url = 'Enter a full address starting with https://';
    const targets = on.map(m => m.target.trim());
    if (ids && !ids.length) e.accounts = 'Choose at least one account.';
    if (!on.length) e.mapping = 'Choose at least one field to send.';
    else if (targets.some(t => !t)) e.mapping = 'Every selected field needs a destination name.';
    else if (new Set(targets).size !== targets.length) e.mapping = 'Two fields use the same destination name.';
    setErrors(e);
    return !Object.keys(e).length;
  };
  const runTest = () => {
    if (!check()) return;
    setTest('busy');
    setTimeout(() => setTest(/fail|error/i.test(f.url) ? 'bad' : 'ok'), 1300);
  };
  const save = () => {
    if (!check()) return;
    saveIntegration({ ...f, name: f.name.trim(), id: f.id || uid('int') });
    toast(f.id ? 'Integration saved.' : 'Integration added. You can now transfer leads to it (simulated).');
    onClose();
  };

  return (
    <Overlay size="lg" title={f.id ? item.name : `Add ${INTEGRATION_TYPES[f.type].label}`} subtitle={<span className="row">{INTEGRATION_TYPES[f.type].hint} <Sim /></span>} onClose={onClose} footer={<>
      {f.id && can('integrations.delete') ? <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={onRemove}>Remove</button> : null}
      <button className="btn btn-secondary" disabled={test === 'busy'} onClick={runTest}>{test === 'busy' ? <Loader2 size={15} className="spin" /> : null}{test === 'busy' ? 'Testing' : 'Test connection'}</button>
      <button className="btn btn-primary" onClick={save}>Save integration</button>
    </>}>
      {test === 'ok' ? <div className="banner t-success" role="status"><CheckCircle2 size={18} /><span>Test passed. The destination accepted a sample lead (simulated, 200 OK).</span></div> : null}
      {test === 'bad' ? <div className="banner t-error" role="alert"><XCircle size={18} /><span>Test failed. The destination did not respond (simulated, 503). Check the address and try again.</span></div> : null}
      <div className="cols-2">
        <Field label="Integration name" error={errors.name}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Sales CRM" /></Field>
        <Field label="Send leads from"><input className="inp" disabled value={orgName(scope)} /></Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '110px minmax(0,1fr)', gap: 14 }}>
        <Field label="HTTP method"><Select label="HTTP method" value={f.method} onChange={v => set('method', v)} options={['POST', 'PUT', 'PATCH'].map(m => [m, m])} /></Field>
        <Field label="Destination URL" error={errors.url} hint="To see a failed test, include the word “fail” in the address."><input className="inp" type="url" value={f.url} onChange={e => set('url', e.target.value)} placeholder="https://crm.yourcompany.example/api/leads" /></Field>
      </div>
      <div className="cols-2">
        <Field label="Authentication"><Select label="Authentication" value={f.auth} onChange={v => set('auth', v)} options={AUTH_TYPES.map(a => [a, a])} /></Field>
        {f.auth !== 'None' ? <Field label={f.auth === 'Basic auth' ? 'Username and password' : f.auth} hint="Turned off in the prototype. Never paste real keys here."><input className="inp" disabled value="demo_key_••••••••••••" /></Field> : null}
      </div>
      <div className="sec"><h3>Accounts to send leads from</h3>
        <Segment label="Accounts" value={ids ? 'some' : 'all'} onChange={v => set('accountIds', v === 'all' ? null : accounts.map(a => a.id))} options={[['all', `All accounts (${accounts.length})`], ['some', 'Choose accounts']]} />
        {errors.accounts ? <div className="err down small" role="alert" style={{ marginTop: 8 }}>{errors.accounts}</div> : null}
        {ids ? PLATFORM_KEYS.map(k => {
          const list = accounts.filter(a => a.platform === k);
          if (!list.length) return null;
          const all = list.map(a => a.id);
          return <div key={k} style={{ marginTop: 14 }}>
            <div className="row between" style={{ marginBottom: 8 }}><span className="row strong"><PlatformLogo platform={k} />{PLATFORMS[k].name}<span className="muted small">{all.filter(id => ids.includes(id)).length} of {list.length}</span></span><button type="button" className="link" onClick={() => flip(all)}>{all.every(id => ids.includes(id)) ? 'Clear' : 'Select all'}</button></div>
            <div className="acc-pick">{list.map(a => <label key={a.id} className="chk small"><input type="checkbox" checked={ids.includes(a.id)} onChange={() => flip([a.id])} /><span className="clip">{a.name}</span></label>)}</div>
          </div>;
        }) : <p className="muted small" style={{ marginTop: 8 }}>Includes accounts you connect later.</p>}
      </div>
      <div className="sec"><h3>Fields to send</h3>
        {errors.mapping ? <div className="banner t-error" role="alert">{errors.mapping}</div> : null}
        <div className="maprow muted small"><span>Lead field</span><span /><span>Name in your system</span></div>
        {f.mapping.map(m => <div key={m.field} className="maprow"><label className="chk"><input type="checkbox" checked={m.on} onChange={e => mapField(m.field, { on: e.target.checked })} />{LEAD_FIELDS.find(x => x.key === m.field).label}</label><ArrowRight size={14} color="var(--text-tertiary)" /><input className="inp" aria-label={`Destination name for ${m.field}`} disabled={!m.on} style={m.on ? undefined : { opacity: 0.5 }} value={m.target} onChange={e => mapField(m.field, { target: e.target.value })} /></div>)}
      </div>
      <div className="sec"><h3>What your system will receive</h3><pre className="code">{`${f.method} ${f.url || 'https://…'}\nContent-Type: application/json\n\n${JSON.stringify(payload, null, 2)}`}</pre></div>
    </Overlay>
  );
}

function Logs({ item, onClose }) {
  const { scoped, retryLog, orgName, can } = useApp();
  const [status, setStatus] = useState('all');
  const mine = scoped.logs.filter(l => (item ? l.integrationId === item.id : true));
  const rows = mine.filter(l => status === 'all' || l.status === status);
  return (
    <Overlay size="lg" title={item ? `${item.name} logs` : 'Delivery logs'} subtitle={<Sim>Simulated deliveries</Sim>} onClose={onClose}>
      <Segment label="Status" value={status} onChange={setStatus} options={[['all', `All ${mine.length}`], ...Object.entries(DELIVERY_STATUS).map(([k, v]) => [k, `${v.label} ${mine.filter(l => l.status === k).length}`])]} />
      {!rows.length ? <Empty title="No deliveries here" text="Deliveries appear when leads are sent to this destination." /> : <div style={{ margin: '14px -22px 0' }}>{rows.slice(0, 80).map(l => (
        <div key={l.id} className="li"><span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{l.leadName}</span><span className="muted small clip">{item ? orgName(l.orgId) : scoped.integrations.find(i => i.id === l.integrationId)?.name ?? 'Removed integration'}, {fmtDateTime(l.at)}{l.code ? `, code ${l.code}` : ''}</span></span>{l.status !== 'delivered' && can('integrations.edit') ? <button className="btn btn-secondary btn-sm" onClick={() => retryLog(l.id)}><RotateCw size={13} />Retry</button> : null}<Pill map={DELIVERY_STATUS} value={l.status} /></div>
      ))}</div>}
    </Overlay>
  );
}

export default function Integrations() {
  const { db, scoped, scope, orgName, saveIntegration, patch, toast, can, logActivity } = useApp();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(null);
  const [logs, setLogs] = useState(null);
  const [remove, setRemove] = useState(null);
  const count = (id, s) => scoped.logs.filter(l => (!id || l.integrationId === id) && l.status === s).length;
  return (
    <>
      <PageHead title="Integration hub" text="Send leads to the CRM or ERP you already use. One setup works with any software that can receive data over the web."><button className="btn btn-secondary" onClick={() => setLogs('all')}>View all logs</button></PageHead>
      <Panel title="How your leads travel today" text="Received from your ads, then delivered to your systems" flush><LeadFlow /></Panel>
      <div className="panel kpis k4" style={{ marginTop: 16 }}>
        <Kpi label="Pending transfer" value={num(scoped.leads.filter(l => !l.transfer).length)} detail="Not sent yet" onClick={() => navigate('/leads?transfer=pending')} />
        <Kpi label="Transferred by API" value={num(scoped.leads.filter(l => l.transfer?.method === 'api').length)} detail="Sent to your software" onClick={() => navigate('/leads?transfer=transferred')} />
        <Kpi label="Transferred by CSV" value={num(scoped.leads.filter(l => l.transfer?.method === 'csv').length)} detail="Downloaded as a file" onClick={() => navigate('/leads?transfer=transferred')} />
        <Kpi label="Failed deliveries" value={num(count(null, 'failed'))} detail="Retry from the logs" onClick={() => setLogs('all')} />
      </div>
      <div style={{ marginBottom: 16 }}><PlatformAccounts /></div>
      <Panel title="Your integrations" text={orgName(scope)} flush>
        {!scoped.integrations.length ? <Empty title="No integrations yet" text="Choose a type below to send leads to your software." /> : scoped.integrations.map(i => {
          const Icon = ICONS[i.type];
          const failed = count(i.id, 'failed');
          return <div key={i.id} className="li" style={{ flexWrap: 'wrap' }}><span className="lic t-neutral"><Icon size={16} /></span><span className="stack grow" style={{ gap: 0, minWidth: 190 }}><span className="strong clip">{i.name}</span><span className="muted small clip">{INTEGRATION_TYPES[i.type].label}, {i.orgId === 'all' ? 'all organizations' : orgName(i.orgId)}, {i.accountIds ? plural(i.accountIds.length, 'account') : 'all accounts'}, {plural(i.mapping.filter(m => m.on).length, 'field')}</span></span>
            <span className="row">{failed ? <span className="pill t-error">{failed} failed</span> : null}<span className="muted small">{num(count(i.id, 'delivered'))} delivered</span><button className="btn btn-ghost btn-sm" onClick={() => setLogs(i)}>Logs</button>{can('integrations.edit') ? <button className="btn btn-secondary btn-sm" onClick={() => setEdit(i)}>Configure</button> : null}<Switch checked={i.enabled} ariaLabel={`${i.name} on or off`} onChange={v => { if (!can('integrations.edit')) return toast('Your role cannot change integrations.', 'error'); saveIntegration({ ...i, enabled: v }); return toast(`${i.name} turned ${v ? 'on' : 'off'}.`); }} /></span></div>;
        })}
      </Panel>
      {can('integrations.create') ? <><h2 style={{ fontSize: 16, margin: '26px 0 12px' }}>Add an integration</h2>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))' }}>
        {Object.entries(INTEGRATION_TYPES).filter(([k]) => db.connectors[k]?.enabled !== false).map(([k, t]) => { const Icon = ICONS[k]; return <button key={k} className="panel" style={{ padding: 16, textAlign: 'left', color: 'inherit', display: 'flex', flexDirection: 'column' }} onClick={() => setEdit(blank(k))}><span className="row between" style={{ width: '100%' }}><span className="lic t-success"><Icon size={16} /></span><Plus size={16} color="var(--text-secondary)" /></span><span className="strong" style={{ display: 'block', marginTop: 10, fontSize: 14 }}>{t.label}</span><span className="muted small">{t.hint}</span></button>; })}
      </div></> : null}
      {edit ? <IntegrationForm item={edit} onClose={() => setEdit(null)} onRemove={() => { setRemove(edit); setEdit(null); }} /> : null}
      {logs ? <Logs item={logs === 'all' ? null : logs} onClose={() => setLogs(null)} /> : null}
      {remove ? <Confirm title={`Remove ${remove.name}?`} text="Leads will no longer be sent there. Past delivery logs are kept." action="Remove" onConfirm={() => { patch({ integrations: db.integrations.filter(i => i.id !== remove.id) }); logActivity('Integration deleted', 'Integrations', { orgId: remove.orgId, status: 'warning', target: remove.name }); toast('Integration removed.'); }} onClose={() => setRemove(null)} /> : null}
    </>
  );
}
