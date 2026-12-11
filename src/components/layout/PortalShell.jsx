import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Building2, Check, ChevronDown, ChevronsLeft, ChevronsRight, CircleHelp, CreditCard, Download, FileText, Info, LayoutDashboard, LogOut, Menu as MenuIcon, PlugZap, Search, Settings, Share2, User, Users, Workflow } from 'lucide-react';
import { brand } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { useAuth } from '../../routes/AuthContext';
import { filterLeads } from '../../utils/metrics';
import { relTime } from '../../utils/dates';
import Avatar from '../common/Avatar';
import { Menu, PlatformLogo, Toasts } from '../ui';

const NAV = [
  ['Collect', [['/dashboard', 'Overview', LayoutDashboard], ['/accounts', 'Connected accounts', PlugZap], ['/leads', 'All leads', Users], ['/organizations', 'Organizations', Building2], ['/sources', 'Lead sources', Share2]]],
  ['Distribute', [['/integrations', 'Integrations', Workflow], ['/exports', 'Exports', Download], ['/reports', 'Reports', FileText]]],
  ['Workspace', [['/billing', 'Usage & billing', CreditCard], ['/settings', 'Settings', Settings]]],
];

function GlobalSearch() {
  const { allLeads, db, patch } = useApp();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const term = q.trim().toLowerCase();
  const leads = term.length > 1 ? filterLeads(allLeads, { q: term }).slice(0, 5) : [];
  const accounts = term.length > 1 ? db.accounts.filter(a => a.name.toLowerCase().includes(term)).slice(0, 3) : [];
  const orgs = term.length > 1 ? db.organizations.filter(o => o.name.toLowerCase().includes(term)).slice(0, 3) : [];
  const go = to => {
    patch({ orgScope: 'all' });
    setOpen(false);
    setQ('');
    navigate(to);
  };
  return (
    <form className="p-search" role="search" onSubmit={e => { e.preventDefault(); if (term) go(`/leads?q=${encodeURIComponent(q.trim())}`); }} onBlur={e => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <span className="inp-icon"><Search size={15} /></span>
      <input className="inp with-icon" value={q} placeholder="Search leads, accounts, organizations" aria-label="Search everything" onFocus={() => setOpen(true)} onChange={e => { setQ(e.target.value); setOpen(true); }} onKeyDown={e => e.key === 'Escape' && setOpen(false)} />
      {open && term.length > 1 ? (
        <div className="pop left" style={{ width: '100%', minWidth: 300 }}>
          {leads.length ? <div className="pop-label">Leads</div> : null}
          {leads.map(l => <button type="button" key={l.id} className="pop-item" onClick={() => go(`/leads?lead=${l.id}`)}><PlatformLogo platform={l.platform} /><span className="grow clip">{l.name}</span><span className="muted small num">{l.phone}</span></button>)}
          {accounts.length ? <div className="pop-label">Accounts</div> : null}
          {accounts.map(a => <button type="button" key={a.id} className="pop-item" onClick={() => go(`/accounts?account=${a.id}`)}><PlatformLogo platform={a.platform} /><span className="clip">{a.name}</span></button>)}
          {orgs.length ? <div className="pop-label">Organizations</div> : null}
          {orgs.map(o => <button type="button" key={o.id} className="pop-item" onClick={() => go(`/leads?org=${o.id}`)}><Building2 size={16} />{o.name}</button>)}
          {!leads.length && !accounts.length && !orgs.length ? <div className="pop-label">Nothing matches “{q.trim()}”.</div> : null}
        </div>
      ) : null}
    </form>
  );
}

function OrgSwitcher() {
  const { db, scope, patch, orgName } = useApp();
  const navigate = useNavigate();
  return (
    <Menu align="left" width={250} trigger={p => (
      <button className="org-btn" aria-label="Switch organization" {...p}><Building2 size={16} style={{ flexShrink: 0 }} /><span className="clip">{scope === 'all' ? 'All organizations' : orgName(scope)}</span><ChevronDown size={14} style={{ flexShrink: 0 }} /></button>
    )}>
      {close => <>
        {[{ id: 'all', name: 'All organizations' }, ...db.organizations].map(o => (
          <button key={o.id} className="pop-item" onClick={() => { patch({ orgScope: o.id }); close(); }}><span className="grow clip">{o.name}</span>{scope === o.id ? <Check size={16} color="var(--primary)" /> : null}</button>
        ))}
        <hr />
        <button className="pop-item" onClick={() => { close(); navigate('/organizations'); }}><Settings size={15} />Manage organizations</button>
      </>}
    </Menu>
  );
}

function Notifications() {
  const { db, patch } = useApp();
  const navigate = useNavigate();
  const unread = db.notifications.filter(n => !n.read).length;
  const markRead = id => patch(s => ({ notifications: s.notifications.map(n => (!id || n.id === id ? { ...n, read: true } : n)) }));
  return (
    <Menu width={360} className="notes" trigger={p => <button className="ibtn" aria-label={`Notifications, ${unread} unread`} {...p}><Bell size={18} />{unread ? <span className="dot">{unread}</span> : null}</button>}>
      {close => <>
        <div className="row between" style={{ padding: '6px 10px' }}><b>Notifications</b>{unread ? <button className="link" onClick={() => markRead()}>Mark all as read</button> : null}</div>
        {db.notifications.map(n => (
          <button key={n.id} className="note" onClick={() => { markRead(n.id); close(); navigate(n.to); }}>
            <span className={`lic t-${n.tone}`}><Bell size={15} /></span>
            <span className="stack grow" style={{ gap: 1 }}><span style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</span><span className="muted small">{n.body}</span><span className="muted small">{relTime(n.at)}{n.read ? '' : ', unread'}</span></span>
          </button>
        ))}
      </>}
    </Menu>
  );
}

export default function PortalShell() {
  const { db } = useApp();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mini, setMini] = useState(false);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const failing = db.accounts.filter(a => a.status === 'expired' || a.status === 'error').length;

  useEffect(() => { const t = setTimeout(() => setReady(true), 450); return () => clearTimeout(t); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const key = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);

  const signOut = () => { logout(); navigate('/login'); };

  return (
    <div className="portal p-shell">
      {open ? <button className="p-scrim" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
      <aside className={`p-rail ${mini && !open ? 'mini' : ''} ${open ? 'open' : ''}`}>
        <div className="p-rail-top"><Link to="/dashboard" aria-label={`${brand.name} overview`}><img src={mini && !open ? brand.icon : brand.logoLight} alt={brand.name} /></Link></div>
        <nav className="p-nav" aria-label="Main">
          {NAV.map(([group, items]) => (
            <div key={group}>
              <div className="p-nav-group">{group}</div>
              {items.map(([to, label, Icon]) => (
                <NavLink key={to} to={to} title={mini ? label : undefined} aria-label={label} className={({ isActive }) => `p-link ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
                  <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
                  {to === '/accounts' && failing ? <span className="count" title={`${failing} need attention`}>{failing}</span> : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="p-rail-foot only-d">
          <button className="p-link" onClick={() => setMini(m => !m)} aria-label={mini ? 'Expand sidebar' : 'Collapse sidebar'}>{mini ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}<span>Collapse</span></button>
        </div>
      </aside>
      <div className="p-main">
        <header className="p-top">
          <button className="ibtn p-menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}><MenuIcon size={20} /></button>
          <OrgSwitcher />
          <GlobalSearch />
          <div className="p-top-right">
            <Link to="/help" className="ibtn" aria-label="Help"><CircleHelp size={18} /></Link>
            <Notifications />
            <Menu width={220} trigger={p => <button className="ibtn" style={{ width: 42 }} aria-label="Your account" {...p}><Avatar name={db.user.name || 'User'} size={30} round /></button>}>
              {close => <>
                <div style={{ padding: '6px 10px' }}><b>{db.user.name}</b><div className="muted small clip">{db.user.email}</div></div><hr />
                <button className="pop-item" onClick={() => { close(); navigate('/settings'); }}><User size={16} />Profile and settings</button>
                <button className="pop-item" onClick={() => { close(); navigate('/billing'); }}><CreditCard size={16} />Usage and billing</button><hr />
                <button className="pop-item danger" onClick={signOut}><LogOut size={16} />Log out</button>
              </>}
            </Menu>
          </div>
        </header>
        <div className="p-demo"><Info size={14} style={{ flexShrink: 0 }} />Prototype with demo data. Connections and deliveries are simulated.</div>
        <main className="p-body">
          {ready ? <Outlet /> : <div aria-label="Loading" role="status"><div className="skel" style={{ height: 34, width: 260, marginBottom: 20 }} /><div className="skel" style={{ height: 150, marginBottom: 16 }} /><div className="skel" style={{ height: 320 }} /></div>}
        </main>
      </div>
      <Toasts />
    </div>
  );
}
