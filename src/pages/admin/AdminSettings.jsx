import { useState } from 'react';
import { useApp } from '../../context/useApp';
import { DEMO_CREDENTIALS } from '../../data/mockUsers';
import Switch from '../../components/common/Switch';
import { Confirm, Field, PageHead, Panel, Select } from '../../components/ui';

const EMAIL = /^\S+@\S+\.\S+$/;

export default function AdminSettings() {
  const { db, updateSystem, resetDemo, toast } = useApp();
  const [f, setF] = useState(db.system);
  const [err, setErr] = useState({});
  const [ask, setAsk] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(f) !== JSON.stringify(db.system);
  const save = e => {
    e.preventDefault();
    const x = {};
    if (!f.platformName.trim()) x.platformName = 'Enter a name.';
    if (!EMAIL.test(f.supportEmail)) x.supportEmail = 'Enter a valid email.';
    const int = (k, lo, hi) => { const n = Number(f[k]); if (!Number.isInteger(n) || n < lo || n > hi) x[k] = `Between ${lo} and ${hi}.`; };
    int('trialDays', 0, 90); int('webhookMaxRetries', 0, 10); int('webhookMaxTimeout', 5, 120);
    if (f.maintenance && !f.maintenanceText.trim()) x.maintenanceText = 'Enter the message organizations will see.';
    setErr(x);
    if (Object.keys(x).length) return;
    const changed = Object.fromEntries(Object.entries({ ...f, trialDays: Number(f.trialDays), webhookMaxRetries: Number(f.webhookMaxRetries), webhookMaxTimeout: Number(f.webhookMaxTimeout) }).filter(([k, v]) => v !== db.system[k]));
    updateSystem(changed);
    toast('System settings saved.');
  };
  const toggle = (k, title, text) => <div className="li" style={{ padding: '12px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">{title}</span><span className="muted small">{text}</span></span><Switch checked={f[k]} onChange={v => set(k, v)} ariaLabel={title} /></div>;
  return (
    <>
      <PageHead title="System settings" text="Platform-wide defaults for every organization." />
      <form onSubmit={save} noValidate style={{ maxWidth: 760 }}>
        <Panel title="Platform">
          <div className="cols-2">
            <Field label="Platform name" error={err.platformName}><input className="inp" value={f.platformName} onChange={e => set('platformName', e.target.value)} /></Field>
            <Field label="Support email" error={err.supportEmail} hint="Shown to suspended organizations."><input className="inp" type="email" value={f.supportEmail} onChange={e => set('supportEmail', e.target.value)} /></Field>
            <Field label="Default plan for new organizations"><Select label="Default plan" value={f.defaultPlanId} onChange={v => set('defaultPlanId', v)} options={db.plans.filter(p => p.active).map(p => [p.id, p.name])} /></Field>
            <Field label="Trial length (days)" error={err.trialDays}><input className="inp" type="number" min="0" max="90" value={f.trialDays} onChange={e => set('trialDays', e.target.value)} /></Field>
          </div>
          {toggle('allowSignups', 'Allow self sign-up', 'People can create an organization from the Create account page.')}
          {toggle('maintenance', 'Maintenance notice', 'Shows a banner across the organization portal.')}
          {f.maintenance ? <Field label="Maintenance message" error={err.maintenanceText}><input className="inp" value={f.maintenanceText} onChange={e => set('maintenanceText', e.target.value)} /></Field> : null}
        </Panel>
        <div style={{ height: 16 }} />
        <Panel title="Webhook limits" text="Organizations cannot configure more than this">
          <div className="cols-2">
            <Field label="Maximum retry attempts" error={err.webhookMaxRetries}><input className="inp" type="number" min="0" max="10" value={f.webhookMaxRetries} onChange={e => set('webhookMaxRetries', e.target.value)} /></Field>
            <Field label="Maximum timeout (seconds)" error={err.webhookMaxTimeout}><input className="inp" type="number" min="5" max="120" value={f.webhookMaxTimeout} onChange={e => set('webhookMaxTimeout', e.target.value)} /></Field>
          </div>
        </Panel>
        <div className="row" style={{ margin: '16px 0 24px' }}><button className="btn btn-primary" disabled={!dirty}>Save settings</button>{dirty ? <button type="button" className="btn btn-ghost" onClick={() => { setF(db.system); setErr({}); }}>Discard changes</button> : null}</div>
      </form>
      <div style={{ maxWidth: 760 }}>
        <Panel title="Demo data">
          <p className="muted" style={{ marginBottom: 10 }}>All data lives in this browser’s storage. Demo sign-ins (fake, prototype only):</p>
          <pre className="code" style={{ marginBottom: 14 }}>{Object.entries(DEMO_CREDENTIALS).map(([e, c]) => `${e}  /  ${c.password}`).join('\n')}</pre>
          <button className="btn btn-danger" onClick={() => setAsk(true)}>Reset all demo data</button>
        </Panel>
      </div>
      {ask ? <Confirm title="Reset the demo?" text="Every organization, user, plan, webhook, invoice and log returns to its starting state." action="Reset demo data" onConfirm={() => { resetDemo(); toast('Demo data reset.'); }} onClose={() => setAsk(false)} /> : null}
    </>
  );
}
