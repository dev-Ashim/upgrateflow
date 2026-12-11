import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CreditCard, KeyRound, LogOut, Monitor, Settings, ShieldCheck, Smartphone } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { filterLeads } from '../../utils/metrics';
import { fmtDateTime } from '../../utils/dates';
import { invoiceStatus } from '../../utils/billing';
import Avatar from '../common/Avatar';
import Switch from '../common/Switch';
import { BaseDrawer } from '../drawers';
import { Empty, Field, KV, OrgMark, PlatformLogo, Segment, Sim } from '../ui';

/** Profile: account information, settings, security and logout. */
export function ProfileDrawer({ admin, onClose, onSignOut }) {
  const { me, role, activeOrg, db, myOrgs, updateUser, patch, toast, can } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState('account');
  const [name, setName] = useState(me?.name ?? '');
  const [pw, setPw] = useState({ now: '', next: '', again: '' });
  const [err, setErr] = useState({});
  const prefs = db.prefs;
  const roleIn = id => db.roles.find(r => r.id === me.memberships.find(m => m.orgId === id)?.roleId)?.name;
  const go = to => { onClose(); navigate(to); };

  const saveName = () => {
    if (!name.trim()) return setErr({ name: 'Enter your name.' });
    setErr({});
    updateUser(me.id, { name: name.trim() }, 'Profile updated');
    return toast('Profile saved.');
  };
  const changePw = () => {
    const e = {};
    if (!pw.now) e.now = 'Enter your current password.';
    if (pw.next.length < 8) e.next = 'Use at least 8 characters.';
    else if (pw.next !== pw.again) e.again = 'The passwords do not match.';
    setErr(e);
    if (Object.keys(e).length) return;
    setPw({ now: '', next: '', again: '' });
    toast('Password changed (simulated).');
  };

  return (
    <BaseDrawer size="md" title="Your account" description={me?.email} onClose={onClose}
      footer={<>
        <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={onSignOut}><LogOut size={15} />Log out</button>
        <button className="btn btn-secondary" onClick={onClose}>Close</button>
      </>}>
      <div className="row" style={{ gap: 14, marginBottom: 16 }}>
        <Avatar name={me?.name || 'User'} size={52} round />
        <div className="stack" style={{ gap: 2 }}><b style={{ fontSize: 16 }}>{me?.name}</b><span className="muted small">{me?.email}</span><span><span className="pill t-neutral">{admin ? 'Super Admin' : `${role?.name ?? 'Member'}, ${activeOrg?.name ?? ''}`}</span></span></div>
      </div>
      <div style={{ marginBottom: 16 }}><Segment label="Profile section" value={tab} onChange={setTab} options={[['account', 'Account'], ['settings', 'Settings'], ['security', 'Security']]} /></div>

      {tab === 'account' ? <>
        <div className="sec"><h3>Account information</h3>
          <KV rows={[['Name', me?.name], ['Email', me?.email], ['Status', me?.status], ['Member since', me?.createdAt ? fmtDateTime(me.createdAt) : '—'], ['Last active', me?.lastActive ? fmtDateTime(me.lastActive) : 'Now']]} />
        </div>
        {!admin ? <div className="sec"><h3>Organizations ({myOrgs.length})</h3>
          {myOrgs.map(o => <div key={o.id} className="li" style={{ padding: '8px 0' }}><OrgMark name={o.name} size={24} /><span className="grow clip">{o.name}</span><span className="muted small">{roleIn(o.id)}</span></div>)}
        </div> : null}
        <div className="sec"><h3>Shortcuts</h3>
          <div className="act-list">
            {admin ? <button className="pop-item" onClick={() => go('/admin/settings')}><Settings size={16} />System settings</button> : <>
              <button className="pop-item" onClick={() => go('/settings')}><Settings size={16} />Organization settings</button>
              {can('billing.view') ? <button className="pop-item" onClick={() => go('/billing')}><CreditCard size={16} />Usage and billing</button> : null}
            </>}
          </div>
        </div>
      </> : null}

      {tab === 'settings' ? <>
        <div className="sec"><h3>Profile</h3>
          <Field label="Display name" error={err.name}><input className="inp" value={name} onChange={e => setName(e.target.value)} /></Field>
          <button className="btn btn-primary btn-sm" disabled={name.trim() === me?.name} onClick={saveName}>Save name</button>
        </div>
        <div className="sec"><h3>Email notifications <Sim /></h3>
          {[['newLead', 'New leads'], ['connection', 'Connection problems'], ['delivery', 'Failed deliveries and transfers'], ['weekly', 'Weekly summary']].map(([k, label]) => (
            <div key={k} className="li" style={{ padding: '9px 0' }}><span className="grow">{label}</span><Switch checked={Boolean(prefs[k])} onChange={v => { patch(s => ({ prefs: { ...s.prefs, [k]: v } })); toast(`${label} emails ${v ? 'on' : 'off'}.`); }} ariaLabel={label} /></div>
          ))}
        </div>
      </> : null}

      {tab === 'security' ? <>
        <div className="sec"><h3 className="row"><KeyRound size={15} />Change password <Sim /></h3>
          <Field label="Current password" error={err.now}><input className="inp" type="password" autoComplete="current-password" value={pw.now} onChange={e => setPw(p => ({ ...p, now: e.target.value }))} /></Field>
          <div className="cols-2">
            <Field label="New password" error={err.next}><input className="inp" type="password" autoComplete="new-password" value={pw.next} onChange={e => setPw(p => ({ ...p, next: e.target.value }))} /></Field>
            <Field label="Repeat new password" error={err.again}><input className="inp" type="password" autoComplete="new-password" value={pw.again} onChange={e => setPw(p => ({ ...p, again: e.target.value }))} /></Field>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={changePw}>Change password</button>
        </div>
        <div className="sec"><h3 className="row"><ShieldCheck size={15} />Two-step verification</h3>
          <div className="li" style={{ padding: '9px 0' }}><span className="stack grow" style={{ gap: 0 }}><span>Authenticator app</span><span className="muted small">Ask for a code when signing in on a new device.</span></span><Switch checked={Boolean(prefs.twoFactor)} onChange={v => { patch(s => ({ prefs: { ...s.prefs, twoFactor: v } })); toast(`Two-step verification ${v ? 'turned on' : 'turned off'} (simulated).`); }} ariaLabel="Two-step verification" /></div>
        </div>
        <div className="sec"><h3>Active sessions</h3>
          <div className="li" style={{ padding: '9px 0' }}><Monitor size={16} /><span className="stack grow" style={{ gap: 0 }}><span>This browser</span><span className="muted small">Pune, India · now</span></span><span className="pill t-success">Current</span></div>
          <div className="li" style={{ padding: '9px 0' }}><Smartphone size={16} /><span className="stack grow" style={{ gap: 0 }}><span>Android phone</span><span className="muted small">Pune, India · 2 days ago</span></span></div>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 6 }} onClick={() => toast('Signed out of other sessions (simulated).')}>Sign out other sessions</button>
        </div>
      </> : null}
    </BaseDrawer>
  );
}

/** Global search in a drawer (instead of a popover under the search box). */
export function SearchDrawer({ admin, onClose }) {
  const { db, scoped, myOrgs, switchOrganization, can } = useApp();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const go = to => { onClose(); navigate(to); };
  const long = term.length > 1;
  const leads = !admin && long && can('leads.view') ? filterLeads(scoped.leads, { q: term }).slice(0, 8) : [];
  const accounts = !admin && long && can('accounts.view') ? scoped.accounts.filter(a => a.name.toLowerCase().includes(term)).slice(0, 5) : [];
  const apis = !admin && long ? scoped.apiIntegrations.filter(a => a.name.toLowerCase().includes(term)).slice(0, 4) : [];
  const orgs = long ? (admin ? db.organizations.filter(o => `${o.name} ${o.code} ${o.contact}`.toLowerCase().includes(term)) : myOrgs.filter(o => o.name.toLowerCase().includes(term))).slice(0, 5) : [];
  const users = admin && long ? db.users.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(term)).slice(0, 6) : [];
  const none = long && !leads.length && !accounts.length && !orgs.length && !users.length && !apis.length;
  return (
    <BaseDrawer size="md" title="Search" description={admin ? 'Organizations and users' : 'Leads, accounts, integrations and organizations'} onClose={onClose}
      footer={!admin && long && can('leads.view') ? <><button className="btn btn-secondary" onClick={onClose}>Close</button><button className="btn btn-primary" onClick={() => go(`/leads?q=${encodeURIComponent(q.trim())}`)}>See all matching leads</button></> : undefined}>
      <form role="search" onSubmit={e => { e.preventDefault(); if (!admin && long && can('leads.view')) go(`/leads?q=${encodeURIComponent(q.trim())}`); }}>
        <input className="inp" value={q} onChange={e => setQ(e.target.value)} placeholder={admin ? 'Search organizations and users' : 'Search leads, accounts, organizations'} aria-label="Search" autoFocus style={{ marginBottom: 14 }} />
      </form>
      {!long ? <p className="muted small">Type at least two characters.</p> : null}
      {none ? <Empty title="No results" text={`Nothing matches “${q.trim()}”.`} /> : null}
      <div className="act-list">
        {leads.length ? <div className="pop-label">Leads</div> : null}
        {leads.map(l => <button key={l.id} className="pop-item" onClick={() => go(`/leads?lead=${l.id}`)}><PlatformLogo platform={l.platform} /><span className="grow clip">{l.name}</span><span className="muted small num">{l.phone}</span></button>)}
        {accounts.length ? <div className="pop-label">Accounts</div> : null}
        {accounts.map(a => <button key={a.id} className="pop-item" onClick={() => go(`/accounts?account=${a.id}`)}><PlatformLogo platform={a.platform} /><span className="clip">{a.name}</span></button>)}
        {apis.length ? <div className="pop-label">API integrations</div> : null}
        {apis.map(a => <button key={a.id} className="pop-item" onClick={() => go('/api-integrations')}><span className="tag mono">{a.method}</span><span className="clip">{a.name}</span></button>)}
        {orgs.length ? <div className="pop-label">{admin ? 'Organizations' : 'Switch organization'}</div> : null}
        {orgs.map(o => <button key={o.id} className="pop-item" onClick={() => (admin ? go(`/admin/organizations?org=${o.id}`) : (onClose(), switchOrganization(o.id)))}><OrgMark name={o.name} size={22} /><span className="grow clip">{o.name}</span>{admin ? <span className="muted small">{o.code}</span> : null}</button>)}
        {users.length ? <div className="pop-label">Users</div> : null}
        {users.map(u => <button key={u.id} className="pop-item" onClick={() => go(`/admin/users?user=${u.id}`)}><Avatar name={u.name} size={22} round /><span className="grow clip">{u.name}</span><span className="muted small clip">{u.email}</span></button>)}
      </div>
    </BaseDrawer>
  );
}

/** Super Admin alerts, worked out from live data so they clear themselves once fixed. */
export function adminAlerts(db, orgName) {
  const overdue = db.invoices.filter(i => invoiceStatus(i) === 'overdue');
  const failed = db.webhookLogs.filter(l => l.status === 'failed');
  const failedTransfers = db.leadTransfers.filter(t => t.status === 'failed' || t.status === 'partially_failed');
  const suspended = db.organizations.filter(o => o.status === 'suspended');
  return [
    ...(overdue.length ? [{ tone: 'error', title: `${overdue.length} overdue invoices`, body: [...new Set(overdue.map(i => orgName(i.orgId)))].join(', '), to: '/admin/billing?status=overdue' }] : []),
    ...(failed.length ? [{ tone: 'warning', title: `${failed.length} failed webhook deliveries`, body: [...new Set(failed.map(l => orgName(l.orgId)))].join(', '), to: '/admin/webhooks?status=failed' }] : []),
    ...(failedTransfers.length ? [{ tone: 'warning', title: `${failedTransfers.length} failed or partial lead transfers`, body: [...new Set(failedTransfers.map(t => orgName(t.orgId)))].join(', '), to: '/admin/activity' }] : []),
    ...(suspended.length ? [{ tone: 'neutral', title: `${suspended.length} suspended organizations`, body: suspended.map(o => o.name).join(', '), to: '/admin/organizations?status=suspended' }] : []),
  ];
}

export function AdminAlertsDrawer({ onClose }) {
  const { db, orgName } = useApp();
  const navigate = useNavigate();
  const items = adminAlerts(db, orgName);
  return (
    <BaseDrawer size="md" title="Needs attention" description="Platform alerts across every organization" onClose={onClose}>
      {!items.length ? <Empty title="Everything looks healthy" text="No overdue invoices, failed deliveries or suspended organizations." /> : items.map(n => (
        <button key={n.title} className="note-item" onClick={() => { onClose(); navigate(n.to); }}>
          <span className={`lic t-${n.tone}`}><AlertTriangle size={15} /></span>
          <span className="stack grow" style={{ gap: 1 }}><span className="strong">{n.title}</span><span className="muted small">{n.body}</span></span>
        </button>
      ))}
    </BaseDrawer>
  );
}
