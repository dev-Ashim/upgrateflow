import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Plus, Trash2, XCircle, Zap } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { uid, validUrl } from '../../utils/format';
import { AUTH_TYPES, OUTCOMES, SOURCE_FIELDS, buildPayload, defaultWebhookMapping, maskSecret, maskedHeaders } from '../../utils/webhooks';
import Switch from '../common/Switch';
import { BaseDrawer } from '../drawers';
import { Field, Select, Sim } from '../ui';

const HEADER = /^[A-Za-z0-9-]+$/;
const KEYNAME = /^[A-Za-z_][\w.-]*$/;

export const blankWebhook = orgId => ({
  orgId, name: '', description: '', url: '', method: 'POST', authType: 'bearer', auth: { set: false },
  headers: [], timeout: 10, retries: 3, autoDelivery: true, status: 'active', mapping: defaultWebhookMapping(),
});

/** Source field -> destination field rows, with a live JSON preview of the payload. */
export function FieldMapping({ mapping, onChange, error, sample, org }) {
  const set = (id, part) => onChange(mapping.map(m => (m.id === id ? { ...m, ...part } : m)));
  const used = new Set(mapping.map(m => m.source).filter(s => s !== 'custom'));
  const next = SOURCE_FIELDS.find(([k]) => k !== 'custom' && !used.has(k))?.[0] ?? 'custom';
  const payload = buildPayload(mapping, sample, org);
  return (
    <>
      {error ? <div className="banner t-error" role="alert">{error}</div> : null}
      <div className="map-head"><span>UpgrateFlow field</span><span /><span>External CRM field</span><span /></div>
      {mapping.map(m => (
        <div key={m.id} className="map-row">
          <div className="stack" style={{ gap: 6 }}>
            <Select label="Source field" value={m.source} onChange={v => set(m.id, { source: v })} options={SOURCE_FIELDS.map(([k, label]) => [k, `${label} (${k})`, k !== 'custom' && k !== m.source && used.has(k)])} />
            {m.source === 'custom' ? <input className="inp mono" aria-label="Custom value" value={m.value} onChange={e => set(m.id, { value: e.target.value })} placeholder="Fixed value, e.g. web-leads" /> : null}
          </div>
          <ArrowRight size={14} color="var(--text-tertiary)" style={{ marginTop: 10 }} />
          <input className="inp mono" aria-label={`Destination field for ${m.source}`} value={m.target} onChange={e => set(m.id, { target: e.target.value })} placeholder="crm_field_name" />
          <button type="button" className="ibtn" aria-label={`Remove mapping for ${m.source}`} onClick={() => onChange(mapping.filter(x => x.id !== m.id))}><Trash2 size={15} /></button>
        </div>
      ))}
      <div className="row wrap" style={{ marginTop: 8 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onChange([...mapping, { id: uid('m'), source: next, target: next === 'custom' ? '' : next, value: '' }])}><Plus size={14} />Add mapping</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...mapping, { id: uid('m'), source: 'custom', target: '', value: '' }])}><Plus size={14} />Add custom field</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(defaultWebhookMapping())}>Reset to default</button>
      </div>
      <div className="sec" style={{ marginTop: 16 }}>
        <h3 className="row between">JSON preview <span className="muted small" style={{ fontWeight: 400 }}>{sample ? `Using lead ${sample.name}` : 'No lead available, values empty'}</span></h3>
        <pre className="code" aria-live="polite">{JSON.stringify(payload, null, 2)}</pre>
      </div>
    </>
  );
}

/** Secret input with show/hide. Never pre-filled with a saved value. */
function Secret({ label, value, onChange, saved, error }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} hint={saved ? `Saved value ${maskSecret(saved === true ? '' : saved)}. Leave empty to keep it, or type a new one to replace it.` : 'Demo only. Never paste a real secret.'}>
      <span style={{ position: 'relative', display: 'block' }}>
        <input className="inp mono" type={show ? 'text' : 'password'} autoComplete="off" value={value} onChange={e => onChange(e.target.value)} placeholder={saved ? 'Unchanged' : ''} style={{ paddingRight: 40 }} />
        <button type="button" className="ibtn" style={{ position: 'absolute', right: 2, top: 1 }} aria-label={show ? 'Hide value' : 'Show value'} onClick={() => setShow(s => !s)}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
      </span>
    </Field>
  );
}

export function TestResult({ result, request }) {
  if (!result) return null;
  return (
    <div className="test-res" role="status">
      <div className={`head ${result.ok ? 't-success' : 't-error'}`}>
        {result.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
        <b>{result.ok ? 'Connection successful' : result.httpStatus === 401 ? 'Authentication failure' : result.httpStatus === 404 ? 'Invalid endpoint' : result.httpStatus === 504 ? 'Timed out' : 'Connection failed'}</b>
        <span className="tag mono">HTTP {result.httpStatus}</span><span className="tag">{result.ms} ms</span><Sim>Simulated test, no request sent</Sim>
      </div>
      {result.error ? <p className="small" style={{ padding: '8px 14px', borderTop: '1px solid var(--border)' }}>{result.error}</p> : null}
      <pre className="code">{`${request}\n\n--- Response ---\nHTTP ${result.httpStatus}\n${result.body ? JSON.stringify(result.body, null, 2) : '(no response body)'}`}</pre>
    </div>
  );
}

const describeRequest = (w, payload) => `${w.method} ${w.url || 'https://…'}\n${Object.entries(maskedHeaders(w)).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${JSON.stringify(payload, null, 2)}`;

/** Create or edit a webhook. Saved credentials are kept only as a masked hint. */
export default function WebhookDrawer({ webhook, onClose, startTab = 'config' }) {
  const { db, scoped, myOrgs, isSuper, createWebhook, updateWebhook, testWebhook, toast } = useApp();
  const editing = Boolean(webhook.id);
  const [tab, setTab] = useState(startTab);
  const [f, setF] = useState({ ...webhook, headers: (webhook.headers || []).map(h => ({ id: uid('h'), ...h })) });
  const [secret, setSecret] = useState({ token: '', key: '', password: '' });
  const [err, setErr] = useState({});
  const [outcome, setOutcome] = useState('auto');
  const [test, setTest] = useState(null);
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setTest(null); };
  const org = db.organizations.find(o => o.id === f.orgId);
  const leads = isSuper ? scoped.leads.filter(l => l.orgId === f.orgId) : scoped.leads;
  const [sampleId, setSampleId] = useState(leads[0]?.id);
  const sample = leads.find(l => l.id === sampleId) || leads[0];
  const typed = { bearer: secret.token, api_key: secret.key, basic: secret.password }[f.authType] || '';
  // What the webhook would look like once saved, with secrets reduced to a masked hint.
  const draft = useMemo(() => ({
    ...f,
    url: f.url.trim(),
    headers: f.headers.filter(h => h.key.trim()).map(({ key, value }) => ({ key: key.trim(), value })),
    auth: f.authType === 'none' ? { set: false } : {
      set: Boolean(typed) || (webhook.authType === f.authType && Boolean(webhook.auth?.set)),
      last4: typed ? typed.slice(-4) : webhook.authType === f.authType ? webhook.auth?.last4 : undefined,
      ...(f.authType === 'api_key' ? { headerName: f.auth.headerName || 'X-API-Key' } : {}),
      ...(f.authType === 'basic' ? { username: f.auth.username || '' } : {}),
    },
  }), [f, typed, webhook]);
  const savedFor = type => (webhook.authType === type && webhook.auth?.set ? webhook.auth.last4 || true : false);

  const validate = () => {
    const e = {};
    const name = f.name.trim();
    if (!name) e.name = 'Enter a webhook name.';
    else if (db.webhooks.some(w => w.id !== f.id && w.orgId === f.orgId && w.name.toLowerCase() === name.toLowerCase())) e.name = 'This organization already has a webhook with this name.';
    if (!validUrl(f.url.trim())) e.url = 'Enter a full endpoint URL starting with https://';
    if (f.authType === 'bearer' && !draft.auth.set) e.token = 'Enter the bearer token.';
    if (f.authType === 'api_key') {
      if (!HEADER.test(f.auth.headerName || '')) e.headerName = 'Use letters, numbers and hyphens, e.g. X-API-Key.';
      if (!draft.auth.set) e.key = 'Enter the API key.';
    }
    if (f.authType === 'basic') {
      if (!(f.auth.username || '').trim()) e.username = 'Enter the username.';
      if (!draft.auth.set) e.password = 'Enter the password.';
    }
    const keys = f.headers.filter(h => h.key.trim() || h.value.trim());
    if (keys.some(h => !HEADER.test(h.key.trim()))) e.headers = 'Header names can only use letters, numbers and hyphens.';
    else if (new Set(keys.map(h => h.key.trim().toLowerCase())).size !== keys.length) e.headers = 'Two custom headers have the same name.';
    const t = Number(f.timeout);
    if (!Number.isInteger(t) || t < 1 || t > db.system.webhookMaxTimeout) e.timeout = `Between 1 and ${db.system.webhookMaxTimeout} seconds.`;
    const r = Number(f.retries);
    if (!Number.isInteger(r) || r < 0 || r > db.system.webhookMaxRetries) e.retries = `Between 0 and ${db.system.webhookMaxRetries}.`;
    const targets = f.mapping.map(m => m.target.trim());
    if (!f.mapping.length) e.mapping = 'Add at least one field mapping.';
    else if (targets.some(x => !x)) e.mapping = 'Every mapping needs an external CRM field name.';
    else if (targets.some(x => !KEYNAME.test(x))) e.mapping = 'Field names must start with a letter or underscore and use no spaces.';
    else if (new Set(targets).size !== targets.length) e.mapping = 'Two mappings use the same external field name.';
    else if (f.mapping.some(m => m.source === 'custom' && !m.value.trim())) e.mapping = 'Custom fields need a value.';
    setErr(e);
    const keysIn = { config: ['name', 'url', 'token', 'headerName', 'key', 'username', 'password', 'headers', 'timeout', 'retries'], mapping: ['mapping'] };
    const bad = Object.keys(e);
    if (bad.length && !bad.some(k => (keysIn[tab] || []).includes(k))) setTab(bad.some(k => keysIn.config.includes(k)) ? 'config' : 'mapping');
    return !bad.length;
  };

  const save = () => {
    if (!validate()) return;
    const data = { ...draft, name: f.name.trim(), description: f.description.trim(), timeout: Number(f.timeout), retries: Number(f.retries) };
    if (editing) {
      const { id: _id, createdAt: _c, createdBy: _b, ...part } = data;
      updateWebhook(webhook.id, part);
      toast('Webhook saved.');
    } else {
      createWebhook(data);
      toast(data.autoDelivery && data.status === 'active' ? 'Webhook created. New leads will be delivered automatically (simulated).' : 'Webhook created.');
    }
    onClose();
  };

  const runTest = async () => {
    if (!validUrl(f.url.trim())) { setErr(x => ({ ...x, url: 'Enter a full endpoint URL starting with https://' })); setTab('config'); return; }
    setTest('busy');
    const result = await testWebhook({ ...draft, id: webhook.id, name: f.name || 'Untitled webhook' }, outcome);
    setTest(result);
  };

  const headerRows = f.headers;
  const setHeader = (id, part) => set('headers', headerRows.map(h => (h.id === id ? { ...h, ...part } : h)));

  return (
    <BaseDrawer size="lg" title={editing ? `Edit ${webhook.name}` : 'Create webhook'} description={<span className="row">Send each new lead to an external CRM, ERP or any software. <Sim /></span>}
      onClose={onClose} onSave={save} saveLabel={editing ? 'Save webhook' : 'Create webhook'}
      steps={<div className="steps tabs-row" role="tablist">{[['config', 'Configuration'], ['mapping', 'Field mapping'], ['test', 'Test connection']].map(([k, label]) => (
        <span key={k} role="tab" tabIndex={0} aria-selected={tab === k} className={tab === k ? 'on' : ''} style={{ cursor: 'pointer' }} onClick={() => setTab(k)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setTab(k)}>
          {label}{k === 'mapping' && err.mapping ? ' (fix)' : ''}{k === 'config' && Object.keys(err).some(x => x !== 'mapping') ? ' (fix)' : ''}
        </span>
      ))}</div>}>
      {tab === 'config' ? <>
        <div className="cols-2">
          <Field label="Webhook name" error={err.name}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Sales CRM" /></Field>
          <Field label="Organization">{isSuper ? <Select label="Organization" value={f.orgId} onChange={v => set('orgId', v)} options={myOrgs.map(o => [o.id, o.name])} /> : <input className="inp" disabled value={org?.name ?? ''} />}</Field>
        </div>
        <Field label="Description"><textarea className="inp" rows={2} value={f.description} onChange={e => set('description', e.target.value)} placeholder="What this webhook is used for" /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: '100px minmax(0,1fr)', gap: 14 }}>
          <Field label="HTTP method"><input className="inp" disabled value="POST" /></Field>
          <Field label="Endpoint URL" error={err.url} hint="Simulated rules: an address containing “invalid”, “unauthorized”, “fail” or “timeout” returns that error."><input className="inp mono" type="url" value={f.url} onChange={e => set('url', e.target.value)} placeholder="https://crm.yourcompany.example/hooks/leads" /></Field>
        </div>
        <div className="sec"><h3>Authentication</h3>
          <div className="radio-cards" role="radiogroup" aria-label="Authentication type">
            {Object.entries(AUTH_TYPES).map(([k, label]) => <label key={k} className={`pickrow ${f.authType === k ? 'on' : ''}`}><input type="radio" name="auth-type" checked={f.authType === k} onChange={() => set('authType', k)} />{label}</label>)}
          </div>
          {f.authType === 'bearer' ? <Secret label="Bearer token" value={secret.token} onChange={v => { setSecret(s => ({ ...s, token: v })); setTest(null); }} saved={savedFor('bearer')} error={err.token} /> : null}
          {f.authType === 'api_key' ? <div className="cols-2">
            <Field label="Header name" error={err.headerName}><input className="inp mono" value={f.auth.headerName || ''} onChange={e => set('auth', { ...f.auth, headerName: e.target.value })} placeholder="X-API-Key" /></Field>
            <Secret label="API key value" value={secret.key} onChange={v => { setSecret(s => ({ ...s, key: v })); setTest(null); }} saved={savedFor('api_key')} error={err.key} />
          </div> : null}
          {f.authType === 'basic' ? <div className="cols-2">
            <Field label="Username" error={err.username}><input className="inp" autoComplete="off" value={f.auth.username || ''} onChange={e => set('auth', { ...f.auth, username: e.target.value })} /></Field>
            <Secret label="Password" value={secret.password} onChange={v => { setSecret(s => ({ ...s, password: v })); setTest(null); }} saved={savedFor('basic')} error={err.password} />
          </div> : null}
          {f.authType === 'none' ? <p className="muted small">Requests are sent without credentials. Use this only for endpoints that check requests another way.</p> : null}
        </div>
        <div className="sec"><h3 className="row between">Custom request headers <button type="button" className="btn btn-ghost btn-sm" onClick={() => set('headers', [...headerRows, { id: uid('h'), key: '', value: '' }])}><Plus size={14} />Add header</button></h3>
          {err.headers ? <div className="err small" role="alert" style={{ color: 'var(--error)', marginBottom: 8 }}>{err.headers}</div> : null}
          {!headerRows.length ? <p className="muted small">No custom headers. Content-Type: application/json is always sent.</p> : headerRows.map(h => (
            <div key={h.id} className="hdr-row">
              <input className="inp mono" aria-label="Header name" value={h.key} onChange={e => setHeader(h.id, { key: e.target.value })} placeholder="X-Header-Name" />
              <input className="inp mono" aria-label="Header value" value={h.value} onChange={e => setHeader(h.id, { value: e.target.value })} placeholder="value" />
              <button type="button" className="ibtn" aria-label="Remove header" onClick={() => set('headers', headerRows.filter(x => x.id !== h.id))}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
        <div className="sec"><h3>Delivery</h3>
          <div className="cols-2">
            <Field label="Request timeout (seconds)" error={err.timeout}><input className="inp" type="number" min="1" max={db.system.webhookMaxTimeout} value={f.timeout} onChange={e => set('timeout', e.target.value)} /></Field>
            <Field label="Retry attempts" error={err.retries} hint="Server errors and timeouts are retried automatically."><input className="inp" type="number" min="0" max={db.system.webhookMaxRetries} value={f.retries} onChange={e => set('retries', e.target.value)} /></Field>
          </div>
          <div className="li" style={{ padding: '10px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">Auto delivery</span><span className="muted small">Send every new lead of {org?.name ?? 'this organization'} to this webhook as soon as it arrives.</span></span><Switch checked={f.autoDelivery} onChange={v => set('autoDelivery', v)} ariaLabel="Auto delivery" /></div>
          <div className="li" style={{ padding: '10px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">Webhook status</span><span className="muted small">{f.status === 'active' ? 'Active: receives deliveries.' : 'Inactive: no deliveries are sent.'}</span></span><Switch checked={f.status === 'active'} onChange={v => set('status', v ? 'active' : 'inactive')} ariaLabel="Webhook active" /></div>
        </div>
      </> : null}

      {tab === 'mapping' ? <>
        <p className="muted" style={{ marginBottom: 14 }}>Match UpgrateFlow lead fields to the field names your CRM expects. The preview updates as you type.</p>
        {leads.length ? <Field label="Preview with lead"><Select label="Preview lead" value={sample?.id} onChange={setSampleId} options={leads.slice(0, 8).map(l => [l.id, `${l.name}, ${l.campaign}`])} /></Field> : null}
        <FieldMapping mapping={f.mapping} onChange={v => set('mapping', v)} error={err.mapping} sample={sample} org={org} />
      </> : null}

      {tab === 'test' ? <>
        <p className="muted" style={{ marginBottom: 14 }}>Sends a sample lead to the endpoint and shows the response. <b>This is simulated:</b> no network request is made.</p>
        <Field label="Simulated outcome" hint="“Follow endpoint rules” decides from the URL and credentials. Pick an outcome to preview each case."><Select label="Simulated outcome" value={outcome} onChange={v => { setOutcome(v); setTest(null); }} options={OUTCOMES} /></Field>
        <button type="button" className="btn btn-primary" disabled={test === 'busy'} onClick={runTest}>{test === 'busy' ? <Loader2 size={15} className="spin" /> : <Zap size={15} />}{test === 'busy' ? 'Testing connection' : 'Test connection'}</button>
        {test && test !== 'busy' ? <TestResult result={test} request={describeRequest(draft, buildPayload(f.mapping, sample, org))} /> : null}
        {!test ? <div className="sec" style={{ marginTop: 16 }}><h3>Sample request</h3><pre className="code">{describeRequest(draft, buildPayload(f.mapping, sample, org))}</pre></div> : null}
      </> : null}
    </BaseDrawer>
  );
}
