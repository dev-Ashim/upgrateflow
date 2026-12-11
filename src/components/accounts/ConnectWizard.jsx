import { useState } from 'react';
import { Check, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { PLATFORMS, brand } from '../../config/brand';
import { availableAccounts } from '../../data/mockAccounts';
import { useApp } from '../../context/useApp';
import { plural, uid } from '../../utils/format';
import { Empty, Field, Overlay, PlatformLogo, Select, Sim } from '../ui';

const PERMISSIONS = {
  facebook: ['See the Pages you manage', 'Read leads from your lead forms', 'See your ad account names'],
  instagram: ['See your Instagram business accounts', 'Read leads from Instagram ads', 'See your ad account names'],
  googleAds: ['See the Google Ads accounts you manage', 'Read lead form submissions', 'See campaign names'],
  linkedin: ['See the company pages you manage', 'Read leads from your Lead Gen Forms', 'See your ad account names'],
  whatsapp: ['See your WhatsApp Business numbers', 'Collect the name and number of people who start a chat', 'See which ad or link each chat came from'],
};

export default function ConnectWizard({ platform, onClose }) {
  const { db, connectAccounts, saveOrg, scope } = useApp();
  const p = PLATFORMS[platform];
  const formNoun = p.formNoun || 'lead form';
  const steps = ['Authorize', 'Accounts', p.formNoun ? 'Chat links' : 'Lead forms', 'Organize'];
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState('');
  const [picked, setPicked] = useState([]);
  const [offForms, setOffForms] = useState([]);
  const [orgFor, setOrgFor] = useState({});
  const [newOrg, setNewOrg] = useState('');
  const [done, setDone] = useState(null);

  const connected = new Set(db.accounts.map(a => a.id));
  const pool = availableAccounts.filter(a => a.platform === platform);
  const businesses = [...new Set(pool.map(a => a.business))];
  const chosen = pool.filter(a => picked.includes(a.id));
  const defaultOrg = scope !== 'all' ? scope : 'new';
  const orgOf = a => orgFor[a.id] ?? defaultOrg;
  const needsNew = chosen.some(a => orgOf(a) === 'new');
  const formCount = chosen.flatMap(a => a.sources.flatMap(s => s.forms)).filter(f => !offForms.includes(f.id)).length;
  const toggle = (list, set, id) => set(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);

  const authorize = () => {
    setBusy('Finding your accounts');
    setTimeout(() => { setBusy(''); setStep(1); }, 1200);
  };
  const finish = () => {
    setBusy('Connecting and collecting the first leads');
    setTimeout(() => {
      let newId;
      if (needsNew) {
        newId = uid('org');
        saveOrg({ id: newId, name: newOrg.trim(), industry: 'Other', city: '', contact: '' });
      }
      const list = chosen.map(a => ({
        ...a, orgId: orgOf(a) === 'new' ? newId : orgOf(a),
        sources: a.sources.map(s => ({ ...s, forms: s.forms.map(f => ({ ...f, monitored: !offForms.includes(f.id) })) })),
      }));
      setDone({ accounts: list.length, leads: connectAccounts(list) });
      setBusy('');
    }, 1300);
  };

  const footer = busy ? null : done ? <button className="btn btn-primary" onClick={onClose}>View connected accounts</button> : <>
    {step ? <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={() => setStep(step - 1)}>Back</button> : null}
    <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
    {step === 0 ? <button className="btn btn-primary" onClick={authorize}>Allow demo access</button> : null}
    {step === 1 ? <button className="btn btn-primary" disabled={!picked.length} onClick={() => setStep(2)}>Continue with {plural(picked.length, 'account')}</button> : null}
    {step === 2 ? <button className="btn btn-primary" disabled={!formCount} onClick={() => setStep(3)}>Continue with {plural(formCount, formNoun)}</button> : null}
    {step === 3 ? <button className="btn btn-primary" disabled={needsNew && !newOrg.trim()} onClick={finish}>Connect {plural(chosen.length, 'account')}</button> : null}
  </>;

  return (
    <Overlay kind="dialog" wide title={`Connect ${p.name}`} subtitle={<Sim>Simulated connection</Sim>} onClose={onClose} footer={footer}
      steps={done ? null : <div className="steps">{steps.map((s, i) => <span key={s} className={i <= step ? 'on' : ''}>{s}</span>)}</div>}>
      {busy ? <div className="empty" role="status"><Loader2 className="spin" size={28} /><h3>{busy}…</h3></div> : done ? (
        <div className="empty"><CheckCircle2 size={38} color="var(--success)" /><h3>{plural(done.accounts, 'account')} connected</h3><p>{done.leads} demo leads were collected. New leads from these accounts now appear in All leads.</p></div>
      ) : step === 0 ? (
        <div className="consent">
          <div className="row" style={{ justifyContent: 'center', gap: 14 }}><PlatformLogo platform={platform} size={40} /><span className="muted">to</span><img src={brand.icon} alt={brand.name} width={42} height={42} /></div>
          <h3 style={{ marginTop: 16, fontSize: 16 }}>Let {brand.name} read your {p.name} leads?</h3>
          <ul>{PERMISSIONS[platform].map(x => <li key={x}><Check size={17} color="var(--success)" style={{ flexShrink: 0 }} />{x}</li>)}</ul>
          <p className="muted small row" style={{ alignItems: 'flex-start', textAlign: 'left' }}><ShieldCheck size={16} style={{ flexShrink: 0 }} />This demo screen stands in for the real {p.name} sign-in. The live product will use the platform’s own secure sign-in and will never ask for your password.</p>
        </div>
      ) : step === 1 ? businesses.map(b => (
        <div key={b} style={{ marginBottom: 18 }}>
          <div className="strong" style={{ marginBottom: 8 }}>{b} <span className="muted small" style={{ fontWeight: 400 }}>business account</span></div>
          {pool.filter(a => a.business === b).map(a => {
            const already = connected.has(a.id);
            const on = picked.includes(a.id);
            return (
              <label key={a.id} className={`pickrow ${on ? 'on' : ''} ${already ? 'dis' : ''}`}>
                <input type="checkbox" checked={on || already} disabled={already} onChange={() => toggle(picked, setPicked, a.id)} />
                <PlatformLogo platform={platform} size={22} />
                <span className="stack grow" style={{ gap: 0 }}><span className="strong clip">{a.name}</span><span className="muted small clip">{p.accountNoun}, ID {a.adAccount}</span></span>
                <span className="muted small">{already ? 'Already connected' : plural(a.sources.flatMap(s => s.forms).length, formNoun)}</span>
              </label>
            );
          })}
        </div>
      )) : step === 2 ? chosen.map(a => (
        <div key={a.id} style={{ marginBottom: 18 }}>
          <div className="row strong" style={{ marginBottom: 8 }}><PlatformLogo platform={platform} />{a.name}</div>
          {a.sources.flatMap(s => s.forms).map(f => (
            <label key={f.id} className={`pickrow ${offForms.includes(f.id) ? '' : 'on'}`}>
              <input type="checkbox" checked={!offForms.includes(f.id)} onChange={() => toggle(offForms, setOffForms, f.id)} />
              <span className="stack grow" style={{ gap: 0 }}><span className="strong">{f.name}</span><span className="muted small">Campaign: {f.campaign}</span></span>
            </label>
          ))}
        </div>
      )) : chosen.length ? (
        <>
          <p className="muted" style={{ marginBottom: 16 }}>Choose which organization each account belongs to. Its leads will be filed there.</p>
          {chosen.map(a => (
            <Field key={a.id} label={a.name}>
              <Select label={`Organization for ${a.name}`} value={orgOf(a)} onChange={v => setOrgFor({ ...orgFor, [a.id]: v })} options={[...db.organizations.map(o => [o.id, o.name]), ['new', 'New organization…']]} />
            </Field>
          ))}
          {needsNew ? <Field label="New organization name"><input className="inp" value={newOrg} onChange={e => setNewOrg(e.target.value)} placeholder="Northwind Group" /></Field> : null}
        </>
      ) : <Empty title="No accounts selected" text="Go back and choose at least one account." />}
    </Overlay>
  );
}
