import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2, Plus, Trash2, XCircle, Zap } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { uid, validUrl } from '../../utils/format';
import { API_AUTH, API_CATEGORIES, HTTP_METHODS, TEMPLATE_FIELDS, describeApiRequest, jsonError, mappingSummary, mask, renderBody, unknownPlaceholders } from '../../utils/apiIntegrations';
import { TestResult } from '../webhooks/WebhookDrawer';
import Switch from '../common/Switch';
import { BaseDrawer } from '../drawers';
import { Field, Segment, Select, Sim } from '../ui';

const HEADER = /^[A-Za-z0-9-]+$/;
const KEYNAME = /^[A-Za-z_][\w-]*$/;
const TABS = [['general', 'General'], ['auth', 'Authentication'], ['headers', 'Headers'], ['body', 'Body & mapping'], ['advanced', 'Advanced']];
const FIELDS_IN = {
  general: ['name', 'url', 'category'],
  auth: ['token', 'username', 'password', 'headerName', 'key', 'customName', 'customValue'],
  headers: ['headers'],
  body: ['body'],
  advanced: ['timeout', 'retries'],
};

/** Secret input with show/hide. Never pre-filled with a saved value. */
function Secret({ label, value, onChange, saved, error }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} hint={saved ? `Saved value ${mask(saved === true ? '' : saved)}. Leave empty to keep it.` : 'Demo only. Never paste a real secret.'}>
      <span style={{ position: 'relative', display: 'block' }}>
        <input className="inp mono" type={show ? 'text' : 'password'} autoComplete="off" value={value} onChange={e => onChange(e.target.value)} placeholder={saved ? 'Unchanged' : ''} style={{ paddingRight: 40 }} />
        <button type="button" className="ibtn" style={{ position: 'absolute', right: 2, top: 1 }} aria-label={show ? 'Hide value' : 'Show value'} onClick={() => setShow(s => !s)}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
      </span>
    </Field>
  );
}

/** Create or edit an API integration. Credentials are stored only as a masked hint. */
export default function ApiIntegrationDrawer({ api, onClose, onSaved }) {
  const { db, scoped, myOrgs, isSuper, saveApiIntegration, testApiIntegration } = useApp();
  const editing = Boolean(api.id);
  const [tab, setTab] = useState('general');
  const [f, setF] = useState(() => ({ ...api, auth: { username: '', headerName: 'X-API-Key', placement: 'header', ...api.auth }, headers: api.headers.map(h => ({ ...h })) }));
  const [secret, setSecret] = useState({ token: '', password: '', key: '', custom: '' });
  const [err, setErr] = useState({});
  const [test, setTest] = useState(null);
  const [outcome, setOutcome] = useState('auto');
  const [extra, setExtra] = useState({ key: '', source: 'full_name', fixed: '' });
  const bodyRef = useRef(null);
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setTest(null); };
  const setAuth = part => set('auth', { ...f.auth, ...part });
  const org = db.organizations.find(o => o.id === f.orgId);
  const sample = scoped.leads.find(l => l.orgId === f.orgId) || scoped.leads[0];
  const bodyErr = jsonError(f.body);
  const unknown = bodyErr ? [] : unknownPlaceholders(f.body);

  const typed = { bearer: secret.token, basic: secret.password, api_key: secret.key, custom: secret.custom }[f.authType] || '';
  const savedFor = type => (api.authType === type && api.auth?.set ? api.auth.last4 || true : false);
  const draft = useMemo(() => ({
    ...f,
    name: f.name.trim(), url: f.url.trim(),
    headers: f.headers.filter(h => h.key.trim()).map(h => ({ ...h, key: h.key.trim() })),
    auth: f.authType === 'none' ? { set: false } : {
      set: Boolean(typed) || (api.authType === f.authType && Boolean(api.auth?.set)),
      last4: typed ? typed.slice(-4) : api.authType === f.authType ? api.auth?.last4 : undefined,
      ...(f.authType === 'basic' ? { username: f.auth.username.trim() } : {}),
      ...(f.authType === 'api_key' ? { headerName: f.auth.headerName.trim(), placement: f.auth.placement } : {}),
      ...(f.authType === 'custom' ? { headerName: f.auth.headerName.trim() } : {}),
    },
  }), [f, typed, api]);

  const validate = () => {
    const e = {};
    if (!draft.name) e.name = 'Enter an integration name.';
    else if (db.apiIntegrations.some(a => a.id !== f.id && a.orgId === f.orgId && a.name.toLowerCase() === draft.name.toLowerCase())) e.name = 'This organization already has an integration with this name.';
    if (!draft.url) e.url = 'Enter the API endpoint URL.';
    else if (!validUrl(draft.url)) e.url = 'Enter a full URL starting with https://';
    if (f.authType === 'bearer' && !draft.auth.set) e.token = 'Enter the bearer token.';
    if (f.authType === 'basic') {
      if (!f.auth.username.trim()) e.username = 'Enter the username.';
      if (!draft.auth.set) e.password = 'Enter the password.';
    }
    if (f.authType === 'api_key') {
      if (!HEADER.test(f.auth.headerName.trim()) && f.auth.placement === 'header') e.headerName = 'Use letters, numbers and hyphens, e.g. X-API-Key.';
      if (!f.auth.headerName.trim()) e.headerName = 'Enter the header or parameter name.';
      if (!draft.auth.set) e.key = 'Enter the API key value.';
    }
    if (f.authType === 'custom') {
      if (!HEADER.test(f.auth.headerName.trim())) e.customName = 'Use letters, numbers and hyphens, e.g. X-Signature.';
      if (!draft.auth.set) e.customValue = 'Enter the header value.';
    }
    const rows = f.headers.filter(h => h.key.trim() || h.value.trim());
    if (rows.some(h => !HEADER.test(h.key.trim()))) e.headers = 'Header names can only use letters, numbers and hyphens.';
    else if (new Set(rows.map(h => h.key.trim().toLowerCase())).size !== rows.length) e.headers = 'Two headers have the same name.';
    if (bodyErr) e.body = `The JSON body is not valid: ${bodyErr}`;
    else if (unknown.length) e.body = `Unknown placeholder${unknown.length > 1 ? 's' : ''}: ${unknown.map(u => `{{${u}}}`).join(', ')}`;
    const t = Number(f.timeout);
    if (!Number.isInteger(t) || t < 1 || t > 60) e.timeout = 'Between 1 and 60 seconds.';
    const r = Number(f.retries);
    if (!Number.isInteger(r) || r < 0 || r > 5) e.retries = 'Between 0 and 5.';
    setErr(e);
    const bad = Object.keys(e);
    if (bad.length && !bad.some(k => FIELDS_IN[tab].includes(k))) setTab(TABS.find(([k]) => bad.some(b => FIELDS_IN[k].includes(b)))[0]);
    return !bad.length;
  };

  const save = () => {
    if (!validate()) return;
    const item = saveApiIntegration({ ...draft, description: f.description.trim(), notes: f.notes.trim(), timeout: Number(f.timeout), retries: Number(f.retries) });
    onSaved?.(item);
    onClose();
  };

  const runTest = async () => {
    if (!validUrl(draft.url)) { setErr(x => ({ ...x, url: 'Enter a full URL starting with https://' })); setTab('general'); return; }
    setTest('busy');
    setTest(await testApiIntegration({ ...draft, id: api.id, name: draft.name || 'Untitled integration' }, outcome));
  };

  const setHeader = (id, part) => set('headers', f.headers.map(h => (h.id === id ? { ...h, ...part } : h)));
  const insert = key => {
    const el = bodyRef.current;
    const token = `{{${key}}}`;
    if (!el) return set('body', f.body + token);
    const { selectionStart: a, selectionEnd: b } = el;
    set('body', f.body.slice(0, a) + token + f.body.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + token.length, a + token.length); });
  };
  const addField = () => {
    const key = extra.key.trim();
    if (!KEYNAME.test(key)) return setErr(x => ({ ...x, extra: 'Use letters, numbers, underscores or hyphens, starting with a letter.' }));
    if (bodyErr) return setErr(x => ({ ...x, extra: 'Fix the JSON body first.' }));
    const obj = JSON.parse(f.body);
    if (Array.isArray(obj) || typeof obj !== 'object' || obj === null) return setErr(x => ({ ...x, extra: 'The body must be a JSON object to add fields.' }));
    obj[key] = extra.source === 'fixed' ? extra.fixed : `{{${extra.source}}}`;
    set('body', JSON.stringify(obj, null, 2));
    setExtra({ key: '', source: 'full_name', fixed: '' });
    setErr(x => ({ ...x, extra: undefined, body: undefined }));
  };
  const summary = bodyErr ? [] : mappingSummary(f.body);
  const preview = renderBody(f.body, sample, org);
  const tabHasErr = k => FIELDS_IN[k].some(x => err[x]);

  return (
    <BaseDrawer size="lg" title={editing ? `Edit ${api.name}` : 'New API integration'} description={<span className="row">Send leads to an external CRM, ERP or any third-party API. <Sim /></span>}
      onClose={onClose} onSave={save} saveLabel={editing ? 'Save changes' : 'Save integration'}
      steps={<div className="steps tabs-row" role="tablist">{TABS.map(([k, label]) => (
        <span key={k} role="tab" tabIndex={0} aria-selected={tab === k} className={tab === k ? 'on' : ''} style={{ cursor: 'pointer' }} onClick={() => setTab(k)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setTab(k)}>
          {label}{tabHasErr(k) ? ' (fix)' : ''}
        </span>
      ))}</div>}>
      {tab === 'general' ? <>
        <div className="cols-2">
          <Field label="Integration name" error={err.name}><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Skyline Sales CRM" autoFocus /></Field>
          <Field label="Organization">{isSuper ? <Select label="Organization" value={f.orgId} onChange={v => set('orgId', v)} options={myOrgs.map(o => [o.id, o.name])} /> : <input className="inp" disabled value={org?.name ?? ''} />}</Field>
        </div>
        <Field label="Description"><textarea className="inp" rows={2} value={f.description} onChange={e => set('description', e.target.value)} placeholder="What this integration is used for" /></Field>
        <Field label="Integration category" group>
          <div className="radio-cards" role="radiogroup" aria-label="Integration category" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
            {Object.entries(API_CATEGORIES).map(([k, label]) => <label key={k} className={`pickrow ${f.category === k ? 'on' : ''}`}><input type="radio" name="api-cat" checked={f.category === k} onChange={() => set('category', k)} />{label}</label>)}
          </div>
        </Field>
        <Field label="HTTP method" group><Segment label="HTTP method" value={f.method} onChange={v => set('method', v)} options={HTTP_METHODS.map(m => [m, m])} /></Field>
        <Field label="API address / endpoint URL" error={err.url} hint="Simulated rules: an address containing “invalid”, “unauthorized”, “timeout”, “fail” or “partial” returns that result.">
          <input className="inp mono" type="url" value={f.url} onChange={e => set('url', e.target.value)} placeholder="https://crm.yourcompany.example/api/leads" />
        </Field>
      </> : null}

      {tab === 'auth' ? <>
        <div className="radio-cards" role="radiogroup" aria-label="Authentication type" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {Object.entries(API_AUTH).map(([k, label]) => <label key={k} className={`pickrow ${f.authType === k ? 'on' : ''}`}><input type="radio" name="api-auth" checked={f.authType === k} onChange={() => set('authType', k)} />{label}</label>)}
        </div>
        {f.authType === 'none' ? <p className="muted small">Requests are sent without credentials. Use this only for endpoints protected another way, such as an IP allow list.</p> : null}
        {f.authType === 'bearer' ? <Secret label="Bearer token" value={secret.token} onChange={v => setSecret(s => ({ ...s, token: v }))} saved={savedFor('bearer')} error={err.token} /> : null}
        {f.authType === 'basic' ? <div className="cols-2">
          <Field label="Username" error={err.username}><input className="inp" autoComplete="off" value={f.auth.username} onChange={e => setAuth({ username: e.target.value })} /></Field>
          <Secret label="Password" value={secret.password} onChange={v => setSecret(s => ({ ...s, password: v }))} saved={savedFor('basic')} error={err.password} />
        </div> : null}
        {f.authType === 'api_key' ? <>
          <Field label="Send the key in" group><Segment label="API key placement" value={f.auth.placement} onChange={v => setAuth({ placement: v })} options={[['header', 'Request header'], ['query', 'Query parameter']]} /></Field>
          <div className="cols-2">
            <Field label={f.auth.placement === 'query' ? 'Parameter name' : 'Header name'} error={err.headerName}><input className="inp mono" value={f.auth.headerName} onChange={e => setAuth({ headerName: e.target.value })} placeholder={f.auth.placement === 'query' ? 'api_key' : 'X-API-Key'} /></Field>
            <Secret label="API key value" value={secret.key} onChange={v => setSecret(s => ({ ...s, key: v }))} saved={savedFor('api_key')} error={err.key} />
          </div>
        </> : null}
        {f.authType === 'custom' ? <div className="cols-2">
          <Field label="Custom header name" error={err.customName}><input className="inp mono" value={f.auth.headerName} onChange={e => setAuth({ headerName: e.target.value })} placeholder="X-Signature" /></Field>
          <Secret label="Custom header value" value={secret.custom} onChange={v => setSecret(s => ({ ...s, custom: v }))} saved={savedFor('custom')} error={err.customValue} />
        </div> : null}
        <div className="sec" style={{ marginTop: 8 }}><h3>How credentials are stored</h3><p className="muted small">Only the last four characters are kept, so screens and logs show a masked value such as {mask('9f2a')}. The full secret is never displayed again.</p></div>
      </> : null}

      {tab === 'headers' ? <>
        <div className="row between" style={{ marginBottom: 10 }}>
          <p className="muted small" style={{ margin: 0 }}>Sent with every request. Turn a header off to keep it without sending it.</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => set('headers', [...f.headers, { id: uid('h'), key: '', value: '', enabled: true }])}><Plus size={14} />Add header</button>
        </div>
        {err.headers ? <div className="banner t-error" role="alert">{err.headers}</div> : null}
        {!f.headers.length ? <p className="muted small">No custom headers.</p> : (
          <div className="stack" style={{ gap: 8 }}>
            {f.headers.map(h => (
              <div key={h.id} className="hdr-row" style={{ gridTemplateColumns: 'auto minmax(0,1fr) minmax(0,1.3fr) 34px', opacity: h.enabled === false ? 0.55 : 1 }}>
                <Switch checked={h.enabled !== false} onChange={v => setHeader(h.id, { enabled: v })} ariaLabel={`Send header ${h.key || 'new header'}`} />
                <input className="inp mono" aria-label="Header name" value={h.key} onChange={e => setHeader(h.id, { key: e.target.value })} placeholder="X-Header-Name" />
                <input className="inp mono" aria-label="Header value" value={h.value} onChange={e => setHeader(h.id, { value: e.target.value })} placeholder="value" />
                <button type="button" className="ibtn" aria-label={`Remove header ${h.key}`} onClick={() => set('headers', f.headers.filter(x => x.id !== h.id))}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
        )}
        <div className="sec" style={{ marginTop: 16 }}><h3>Headers as sent</h3><pre className="code">{describeApiRequest(draft, {}).split('\n\n')[0]}</pre></div>
      </> : null}

      {tab === 'body' ? <>
        <div className="row between" style={{ marginBottom: 6 }}>
          <span className="strong">JSON request body</span>
          {bodyErr ? <span className="pill t-error">Invalid JSON</span> : unknown.length ? <span className="pill t-warning">Unknown placeholder</span> : <span className="pill t-success">Valid JSON</span>}
        </div>
        <textarea ref={bodyRef} className="inp mono" rows={12} spellCheck={false} value={f.body} onChange={e => set('body', e.target.value)} aria-label="JSON request body" aria-invalid={Boolean(err.body || bodyErr)} style={{ fontSize: 12.5, lineHeight: 1.5 }} />
        {err.body || bodyErr ? <div className="err small" role="alert" style={{ color: 'var(--error)', marginTop: 4 }}>{err.body || bodyErr}</div> : null}
        <div className="small muted" style={{ margin: '10px 0 6px' }}>Insert a lead field at the cursor:</div>
        <div className="chips">{TEMPLATE_FIELDS.map(([k, label]) => <button key={k} type="button" className="tag mono" style={{ border: 0, cursor: 'pointer' }} title={label} onClick={() => insert(k)}>{`{{${k}}}`}</button>)}</div>

        <div className="sec" style={{ marginTop: 16 }}><h3>Add a custom payload field</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) auto', gap: 8, alignItems: 'start' }}>
            <input className="inp mono" aria-label="Destination field name" value={extra.key} onChange={e => setExtra(x => ({ ...x, key: e.target.value }))} placeholder="destination_field" />
            <Select label="Value" value={extra.source} onChange={v => setExtra(x => ({ ...x, source: v }))} options={[...TEMPLATE_FIELDS.map(([k, label]) => [k, label]), ['fixed', 'Fixed value']]} />
            <button type="button" className="btn btn-secondary" onClick={addField}><Plus size={14} />Add</button>
          </div>
          {extra.source === 'fixed' ? <input className="inp" style={{ marginTop: 8 }} aria-label="Fixed value" value={extra.fixed} onChange={e => setExtra(x => ({ ...x, fixed: e.target.value }))} placeholder="Fixed value, e.g. upgrateflow" /> : null}
          {err.extra ? <div className="err small" style={{ color: 'var(--error)', marginTop: 4 }}>{err.extra}</div> : null}
        </div>

        <div className="sec"><h3>Field mapping summary</h3>
          {!summary.length ? <p className="muted small">Fix the JSON to see the mapping.</p> : (
            <div className="tbl-wrap" style={{ border: '1px solid var(--border)', borderRadius: 8 }}><table className="tbl"><thead><tr><th>Destination field</th><th>UpgrateFlow value</th></tr></thead>
              <tbody>{summary.map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td>{v}</td></tr>)}</tbody></table></div>
          )}
        </div>
        <div className="sec"><h3 className="row between">Sample JSON preview <span className="muted small" style={{ fontWeight: 400 }}>{sample ? `Using lead ${sample.name}` : 'No lead available'}</span></h3><pre className="code">{JSON.stringify(preview, null, 2)}</pre></div>
      </> : null}

      {tab === 'advanced' ? <>
        <div className="cols-2">
          <Field label="Request timeout (seconds)" error={err.timeout}><input className="inp" type="number" min="1" max="60" value={f.timeout} onChange={e => set('timeout', e.target.value)} /></Field>
          <Field label="Retry attempts" error={err.retries} hint="Server errors and timeouts are retried."><input className="inp" type="number" min="0" max="5" value={f.retries} onChange={e => set('retries', e.target.value)} /></Field>
        </div>
        <div className="li" style={{ padding: '10px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">Integration enabled</span><span className="muted small">{f.status === 'active' ? 'Active: can receive leads manually and from automation rules.' : 'Inactive: nothing is sent until it is turned on.'}</span></span><Switch checked={f.status === 'active'} onChange={v => set('status', v ? 'active' : 'inactive')} ariaLabel="Integration enabled" /></div>
        <Field label="Custom notes"><textarea className="inp" rows={3} value={f.notes} onChange={e => set('notes', e.target.value)} placeholder="Owner, contact person, field rules…" /></Field>
        <div className="sec"><h3>Test connection</h3>
          <Field label="Simulated outcome"><Select label="Simulated outcome" value={outcome} onChange={v => { setOutcome(v); setTest(null); }} options={[['auto', 'Follow endpoint rules'], ['success', 'Successful connection'], ['auth', 'Authentication failure'], ['invalid', 'Invalid endpoint'], ['timeout', 'Timeout']]} /></Field>
          <button type="button" className="btn btn-secondary" disabled={test === 'busy'} onClick={runTest}>{test === 'busy' ? <Loader2 size={15} className="spin" /> : <Zap size={15} />}{test === 'busy' ? 'Testing…' : 'Test connection'}</button>
          {test && test !== 'busy' ? <TestResult result={test} request={describeApiRequest(draft, preview)} /> : null}
        </div>
      </> : null}

      {Object.keys(err).filter(k => err[k] && k !== 'extra').length ? (
        <div className="banner t-error" role="alert" style={{ marginTop: 16, marginBottom: 0 }}><XCircle size={16} />Some fields need attention. Tabs marked “(fix)” have errors.</div>
      ) : editing ? <div className="muted small row" style={{ marginTop: 16 }}><CheckCircle2 size={14} />Integration ID <span className="mono">{api.id}</span></div> : null}
    </BaseDrawer>
  );
}
