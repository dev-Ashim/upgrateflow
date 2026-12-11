import { useState } from 'react';
import { useApp } from '../../context/useApp';
import Switch from '../../components/common/Switch';
import { Confirm, Field, PageHead, Panel, Segment } from '../../components/ui';

const PREFS = [['newLead', 'New leads', 'Tell me when a new lead arrives'], ['connection', 'Connection problems', 'Tell me when an account expires or stops syncing'], ['delivery', 'Failed deliveries', 'Tell me when a lead does not reach my CRM or ERP'], ['weekly', 'Weekly summary', 'Send a summary every Monday']];

export default function Settings() {
  const { db, me, patch, toast, resetDemo, updateUser, can } = useApp();
  const [tab, setTab] = useState('profile');
  const [f, setF] = useState({ name: me?.name ?? '', email: me?.email ?? '', phone: me?.phone ?? '' });
  const [error, setError] = useState('');
  const [ask, setAsk] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const pref = (k, v) => {
    if (k === 'autoDeliver' && !can('integrations.edit')) return toast('Your role cannot change lead delivery.', 'error');
    return patch(s => ({ prefs: { ...s.prefs, [k]: v } }));
  };
  const save = e => {
    e.preventDefault();
    const name = f.name.trim();
    const email = f.email.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) return setError('Enter your name and a valid email.');
    if (f.phone && !/^[+\d][\d\s-]{6,}$/.test(f.phone)) return setError('Enter a valid phone number, or leave it empty.');
    if (db.users.some(u => u.id !== me.id && u.email.toLowerCase() === email.toLowerCase())) return setError('Another account already uses this email.');
    setError('');
    updateUser(me.id, { name, email, phone: f.phone.trim() }, 'Profile updated');
    return toast('Profile saved.');
  };
  const toggleRow = ([k, title, text]) => <div key={k} className="li" style={{ padding: '12px 0' }}><span className="stack grow" style={{ gap: 0 }}><span className="strong">{title}</span><span className="muted small">{text}</span></span><Switch checked={db.prefs[k]} onChange={v => pref(k, v)} ariaLabel={title} /></div>;
  return (
    <>
      <PageHead title="Settings" />
      <div style={{ marginBottom: 16 }}><Segment label="Settings section" value={tab} onChange={setTab} options={[['profile', 'Profile'], ['notify', 'Notifications'], ['delivery', 'Lead delivery'], ['demo', 'Demo data']]} /></div>
      <div style={{ maxWidth: 660 }}>
        {tab === 'profile' ? <Panel title="Your profile" text="Used for activity logs and exports."><form onSubmit={save}><div className="cols-2"><Field label="Full name"><input className="inp" value={f.name} onChange={e => set('name', e.target.value)} /></Field><Field label="Email"><input className="inp" type="email" value={f.email} onChange={e => set('email', e.target.value)} /></Field><Field label="Phone"><input className="inp" value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="Optional" /></Field></div>{error ? <p className="down small" role="alert" style={{ marginBottom: 10 }}>{error}</p> : null}<button className="btn btn-primary">Save changes</button></form></Panel> : null}
        {tab === 'notify' ? <Panel title="Notifications" text="Saved here, but the prototype does not send real messages.">{PREFS.map(toggleRow)}</Panel> : null}
        {tab === 'delivery' ? <Panel title="Lead delivery">{!can('integrations.edit') ? <p className="muted small">Only roles that can edit integrations change this setting.</p> : null}{toggleRow(['autoDeliver', 'Send new leads automatically', 'Send each new lead to every integration that is switched on'])}</Panel> : null}
        {tab === 'demo' ? <Panel title="Demo data"><p className="muted" style={{ marginBottom: 14 }}>Everything you change is saved in this browser only. Reset to start the demo from the beginning.</p><button className="btn btn-danger" onClick={() => setAsk(true)}>Reset demo data</button></Panel> : null}
      </div>
      {ask ? <Confirm title="Reset the demo?" text="All changes will be removed: edited leads, notes, connected accounts, integrations and exports." action="Reset demo data" onConfirm={() => { resetDemo(); toast('Demo data reset.'); }} onClose={() => setAsk(false)} /> : null}
    </>
  );
}
