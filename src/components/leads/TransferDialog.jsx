import { useState } from 'react';
import { Braces, CheckCircle2, Loader2, Mail, XCircle } from 'lucide-react';
import ExportEmailDrawer from '../transfers/ExportEmailDrawer';
import { AUTH_TYPES, defaultMapping } from '../../data/mockIntegrations';
import { useApp } from '../../context/useApp';
import { covers } from '../../utils/transfer';
import { num, plural, uid, validUrl } from '../../utils/format';
import { Field, Overlay, Select, Sim } from '../ui';

const METHODS = [
  ['api', Braces, 'Send by API', 'Send the leads straight to your CRM or ERP'],
  ['csv', Mail, 'Email CSV', 'Generate a CSV and send it by email'],
];

/** Moves leads from Pending to Transferred, either through the customer's API or as a CSV file. */
export default function TransferDialog({ leads, onClose }) {
  const { db, scoped, can, deliver, saveIntegration } = useApp();
  const [emailing, setEmailing] = useState(false);
  const options = scoped.integrations.filter(i => i.enabled).map(i => ({ ...i, leads: leads.filter(l => covers(i, l)) })).filter(i => i.leads.length);
  const [method, setMethod] = useState(can('leads.export') && !can('integrations.create') && !scoped.integrations.some(i => i.enabled) ? 'csv' : 'api');
  const [target, setTarget] = useState(options[0]?.id ?? 'new');
  const [api, setApi] = useState({ name: '', url: '', method: 'POST', auth: 'API key' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const set = part => { setApi(a => ({ ...a, ...part })); setErrors({}); };
  const chosen = options.find(i => i.id === target);
  const canNew = can('integrations.create') && db.connectors.rest?.enabled !== false;
  const blocked = method === 'api' && target === 'new' && !canNew;
  const count = method === 'csv' || target === 'new' ? leads.length : chosen.leads.length;

  const submit = async () => {
    if (method === 'csv') {
      // CSV files are emailed, never downloaded automatically.
      setEmailing(true);
      return;
    }
    let destination = chosen;
    if (target === 'new') {
      const e = {};
      if (!api.name.trim()) e.name = 'Enter a name.';
      if (!validUrl(api.url)) e.url = 'Enter a full address starting with https://';
      setErrors(e);
      if (Object.keys(e).length) return;
      const orgs = new Set(leads.map(l => l.orgId));
      destination = { ...api, name: api.name.trim(), id: uid('int'), type: 'rest', orgId: orgs.size === 1 ? leads[0].orgId : 'all', accountIds: null, enabled: true, mapping: defaultMapping() };
      saveIntegration(destination);
    }
    setBusy(true);
    const list = leads.filter(l => covers(destination, l));
    const ok = await deliver(list, [destination]);
    setBusy(false);
    setResult({ ok, count: list.length, to: destination.name });
  };

  const footer = busy ? null : result ? <button className="btn btn-primary" onClick={onClose}>Done</button> : <>
    <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
    <button className="btn btn-primary" disabled={blocked} onClick={submit}>{method === 'api' ? `Send ${plural(count, 'lead')}` : `Continue to email ${plural(count, 'lead')}`}</button>
  </>;

  if (emailing) return <ExportEmailDrawer leads={leads} onClose={onClose} />;

  return (
    <Overlay size="lg" title={`Transfer ${plural(leads.length, 'lead')}`} subtitle="Choose how you want to receive these leads" onClose={busy ? () => {} : onClose} footer={footer}>
      {busy ? <div className="empty" role="status"><Loader2 className="spin" size={28} /><h3>Sending {plural(count, 'lead')}…</h3></div> : result ? (
        <div className="empty" role="status">
          {result.ok ? <CheckCircle2 size={38} color="var(--success)" /> : <XCircle size={38} color="var(--error)" />}
          <h3>{result.ok ? `${plural(result.count, 'lead')} transferred` : 'The leads were not sent'}</h3>
          <p>{result.ok ? `Sent to ${result.to}. You can find them under Transferred.` : `${result.to} did not respond. The leads are still Pending, so you can try again.`}</p>
          {method === 'api' ? <Sim>Simulated delivery</Sim> : null}
        </div>
      ) : <>
        <div className="tr-methods" role="radiogroup" aria-label="Transfer method">
          {METHODS.filter(([key]) => key !== 'csv' || can('leads.export')).map(([key, Icon, title, text]) => (
            <label key={key} className={`pickrow ${method === key ? 'on' : ''}`}>
              <input type="radio" name="transfer-method" checked={method === key} onChange={() => setMethod(key)} />
              <Icon size={20} style={{ flexShrink: 0 }} />
              <span className="stack grow" style={{ gap: 0 }}><span className="strong">{title}</span><span className="muted small">{text}</span></span>
            </label>
          ))}
        </div>
        {method === 'csv' ? <p className="muted">Next you choose the fields and the recipient. Once the email is sent, these leads move to Transferred. Nothing is downloaded automatically: the file stays available in Export history.</p> : <>
          <div className="strong" style={{ marginBottom: 8 }}>Send to <Sim /></div>
          {options.map(i => (
            <label key={i.id} className={`pickrow ${target === i.id ? 'on' : ''}`}>
              <input type="radio" name="transfer-target" checked={target === i.id} onChange={() => setTarget(i.id)} />
              <span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{i.name}</span><span className="muted small clip">{i.url}</span></span>
              <span className="muted small">{i.leads.length === leads.length ? 'All leads' : `${num(i.leads.length)} of ${num(leads.length)} leads`}</span>
            </label>
          ))}
          {canNew ? <label className={`pickrow ${target === 'new' ? 'on' : ''}`}>
            <input type="radio" name="transfer-target" checked={target === 'new'} onChange={() => setTarget('new')} />
            <span className="strong">Use a new API</span>
          </label> : !options.length ? <p className="muted">No integration is switched on for this organization. Ask an admin to add one.</p> : null}
          {chosen && count < leads.length ? <p className="muted small">{chosen.name} only receives leads from its own organization and accounts. The other {plural(leads.length - count, 'lead')} will stay Pending.</p> : null}
          {target === 'new' && canNew ? <div style={{ marginTop: 14 }}>
            <div className="cols-2">
              <Field label="Name" error={errors.name}><input className="inp" value={api.name} onChange={e => set({ name: e.target.value })} placeholder="Sales CRM" /></Field>
              <Field label="HTTP method"><Select label="HTTP method" value={api.method} onChange={v => set({ method: v })} options={['POST', 'PUT', 'PATCH'].map(m => [m, m])} /></Field>
            </div>
            <Field label="API address" error={errors.url} hint="Saved under Integrations, so you can use it again."><input className="inp" type="url" value={api.url} onChange={e => set({ url: e.target.value })} placeholder="https://crm.yourcompany.example/api/leads" /></Field>
            <div className="cols-2">
              <Field label="Authentication"><Select label="Authentication" value={api.auth} onChange={v => set({ auth: v })} options={AUTH_TYPES.map(a => [a, a])} /></Field>
              {api.auth !== 'None' ? <Field label={api.auth} hint="Turned off in the prototype. Never paste real keys here."><input className="inp" disabled value="demo_key_••••••••••••" /></Field> : null}
            </div>
          </div> : null}
        </>}
      </>}
    </Overlay>
  );
}
