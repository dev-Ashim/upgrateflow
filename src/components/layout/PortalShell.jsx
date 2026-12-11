import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowRightLeft, Bell, Braces, History, Zap, Blocks, Boxes, Building2, ChevronsLeft, ChevronsRight, CircleHelp, CreditCard, Download, FileText, Gauge, Info, KeyRound, LayoutDashboard, ListChecks, Menu as MenuIcon, Package, PlugZap, Receipt, Search, Settings, Share2, ShieldCheck, Users, UsersRound, Webhook, Workflow, Wrench } from 'lucide-react';
import { brand } from '../../config/brand';
import { useApp } from '../../context/useApp';
import { useAuth } from '../../routes/AuthContext';
import { ROUTE_PERMS } from '../../utils/access';
import Avatar from '../common/Avatar';
import OrgSwitcher from './OrgSwitcher';
import NotificationDrawer from '../notifications/NotificationDrawer';
import { AdminAlertsDrawer, ProfileDrawer, SearchDrawer, adminAlerts } from '../shell/ShellDrawers';
import { Empty, Toasts } from '../ui';

const ORG_NAV = [
  ['Collect', [['/dashboard', 'Overview', LayoutDashboard], ['/accounts', 'Connected accounts', PlugZap], ['/leads', 'All leads', Users], ['/organizations', 'Organizations', Building2], ['/sources', 'Lead sources', Share2]]],
  ['Distribute', [['/integrations', 'Integrations', Workflow], ['/api-integrations', 'API integrations', Braces], ['/webhooks', 'Webhook integrations', Webhook], ['/transfers', 'Lead transfers', ArrowRightLeft]]],
  ['Automate', [['/automation', 'Automation rules', Zap], ['/automation-history', 'Automation history', History]]],
  ['Monitor', [['/webhook-logs', 'Webhook delivery logs', ListChecks], ['/exports', 'Exports', Download], ['/activity', 'Activity logs', Activity]]],
  ['Workspace', [['/team', 'Team & users', UsersRound], ['/billing', 'Usage & billing', CreditCard], ['/reports', 'Reports', FileText], ['/settings', 'Settings', Settings], ['/help', 'Help', CircleHelp]]],
];

const ADMIN_NAV = [
  ['Platform', [['/admin/dashboard', 'Overview', Gauge], ['/admin/organizations', 'Organizations', Building2], ['/admin/users', 'Users', Users], ['/admin/roles', 'Roles & permissions', KeyRound]]],
  ['Revenue', [['/admin/plans', 'Subscription plans', Package], ['/admin/addons', 'Add-ons', Boxes], ['/admin/billing', 'Billing & payments', Receipt]]],
  ['Operations', [['/admin/activity', 'Activity logs', Activity], ['/admin/webhooks', 'Webhook monitoring', Webhook], ['/admin/integrations', 'Global integrations', Blocks], ['/admin/settings', 'System settings', Wrench]]],
];

/** Top bar button that opens global search in a drawer (no popover). Ctrl+K / Cmd+K also opens it. */
function SearchButton({ admin }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  return (
    <>
      <button type="button" className="p-search-btn" aria-haspopup="dialog" onClick={() => setOpen(true)}><Search size={15} /><span className="clip">{admin ? 'Search organizations and users' : 'Search leads, accounts, organizations'}</span><kbd>Ctrl K</kbd></button>
      {open ? <SearchDrawer admin={admin} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function OrgNotifications() {
  const { scoped } = useApp();
  const [open, setOpen] = useState(false);
  const unread = scoped.notifications.filter(n => !n.read && !n.archived).length;
  return (
    <>
      <button className="ibtn" aria-label={`Notifications, ${unread} unread`} aria-haspopup="dialog" onClick={() => setOpen(true)}><Bell size={18} />{unread ? <span className="dot">{unread > 99 ? '99+' : unread}</span> : null}</button>
      {open ? <NotificationDrawer onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function AdminAlerts() {
  const { db, orgName } = useApp();
  const [open, setOpen] = useState(false);
  const count = adminAlerts(db, orgName).length;
  return (
    <>
      <button className="ibtn" aria-label={`Alerts, ${count}`} aria-haspopup="dialog" onClick={() => setOpen(true)}><Bell size={18} />{count ? <span className="dot">{count}</span> : null}</button>
      {open ? <AdminAlertsDrawer onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function Suspended() {
  const { activeOrg, myOrgs, switchOrganization, db } = useApp();
  const others = myOrgs.filter(o => o.status === 'active');
  return (
    <section className="panel">
      <Empty icon={AlertTriangle} title={`${activeOrg.name} is suspended`} text={`${activeOrg.suspendedReason || 'This organization has been suspended.'} Lead collection and deliveries are paused. Contact ${db.system.supportEmail} to restore access.`}>
        <div className="row wrap" style={{ justifyContent: 'center' }}>{others.map(o => <button key={o.id} className="btn btn-secondary btn-sm" onClick={() => switchOrganization(o.id)}>Open {o.name}</button>)}</div>
      </Empty>
    </section>
  );
}

export default function PortalShell({ variant = 'org' }) {
  const { me, can, activeOrg, scoped, db, logActivity, patch } = useApp();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mini, setMini] = useState(false);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(false);
  const admin = variant === 'admin';
  const failing = scoped.accounts.filter(a => a.status === 'expired' || a.status === 'error').length;
  const failedHooks = scoped.webhookLogs.filter(l => l.status === 'failed').length;
  // Navigation follows permissions: pages this role cannot open are not listed.
  const nav = admin ? ADMIN_NAV : ORG_NAV.map(([g, items]) => [g, items.filter(([to]) => !ROUTE_PERMS[to] || can(ROUTE_PERMS[to]))]).filter(([, items]) => items.length);
  const home = admin ? '/admin/dashboard' : '/dashboard';
  const blocked = !admin && activeOrg?.status === 'suspended' && !['/organizations', '/help', '/settings'].includes(pathname);

  useEffect(() => { const t = setTimeout(() => setReady(true), 350); return () => clearTimeout(t); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const key = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);

  const signOut = () => {
    logActivity('Logout', 'Auth', { target: admin ? 'Super Admin portal' : 'Organization portal' });
    patch(s => ({ users: s.users.map(u => (u.id === me.id ? { ...u, lastActive: new Date().toISOString() } : u)) }));
    logout();
    navigate('/login');
  };

  return (
    <div className={`portal p-shell ${admin ? 'is-admin' : ''}`}>
      {open ? <button className="p-scrim" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
      <aside className={`p-rail ${mini && !open ? 'mini' : ''} ${open ? 'open' : ''}`}>
        <div className="p-rail-top"><Link to={home} aria-label={`${brand.name} overview`}><img src={mini && !open ? brand.icon : brand.logoLight} alt={brand.name} /></Link></div>
        {admin ? <div className="p-portal-tag"><ShieldCheck size={14} /><span>Super Admin</span></div> : null}
        <nav className="p-nav" aria-label="Main">
          {nav.map(([group, items]) => (
            <div key={group}>
              <div className="p-nav-group">{group}</div>
              {items.map(([to, label, Icon]) => (
                <NavLink key={to} to={to} title={mini ? label : undefined} aria-label={label} className={({ isActive }) => `p-link ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}>
                  <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
                  {to === '/accounts' && failing ? <span className="count" title={`${failing} need attention`}>{failing}</span> : null}
                  {to === '/webhook-logs' && failedHooks ? <span className="count" title={`${failedHooks} failed deliveries`}>{failedHooks}</span> : null}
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
          {admin ? <span className="portal-chip"><ShieldCheck size={15} />Super Admin portal</span> : <OrgSwitcher />}
          <SearchButton admin={admin} />
          <div className="p-top-right">
            {!admin ? <Link to="/help" className="ibtn" aria-label="Help"><CircleHelp size={18} /></Link> : null}
            {admin ? <AdminAlerts /> : <OrgNotifications />}
            <button className="ibtn" style={{ width: 42 }} aria-label="Your account" aria-haspopup="dialog" onClick={() => setProfile(true)}><Avatar name={me?.name || 'User'} size={30} round /></button>
          </div>
        </header>
        {!admin && db.system.maintenance ? <div className="p-demo t-maint"><Wrench size={14} style={{ flexShrink: 0 }} />{db.system.maintenanceText}</div> : null}
        <div className="p-demo"><Info size={14} style={{ flexShrink: 0 }} />Prototype with demo data. Connections, payments and webhook deliveries are simulated.</div>
        <main className="p-body">
          {!ready ? <div aria-label="Loading" role="status"><div className="skel" style={{ height: 34, width: 260, marginBottom: 20 }} /><div className="skel" style={{ height: 150, marginBottom: 16 }} /><div className="skel" style={{ height: 320 }} /></div>
            : blocked ? <Suspended /> : !admin && !activeOrg ? <section className="panel"><Empty icon={Building2} title="You are not part of an organization yet" text="Create an organization to start collecting leads."><Link className="btn btn-primary" to="/organizations">Create organization</Link></Empty></section>
              : <Outlet />}
        </main>
      </div>
      {profile ? <ProfileDrawer admin={admin} onClose={() => setProfile(false)} onSignOut={signOut} /> : null}
      <Toasts />
    </div>
  );
}
