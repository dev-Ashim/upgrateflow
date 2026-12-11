import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Icon } from '../components/common';
import { colors } from '../theme';
import { currentUser } from '../data/user';
import { useAuth } from './AuthContext';
import icon from '../assets/images/upgrateflow-icon.png';
import logo from '../assets/images/upgrateflow-logo.png';

const PRIMARY_TABS = [
  { to: '/dashboard', label: 'Home', icon: 'home' },
  { to: '/leads', label: 'Leads', icon: 'leads' },
  { to: '/integrations', label: 'Integrations', icon: 'connect' },
  { to: '/analytics', label: 'Analytics', icon: 'chart' },
  { to: '/activity', label: 'Activity', icon: 'activity' },
];

const SECONDARY_TABS = [
  { to: '/notifications', label: 'Notifications', icon: 'bell' },
  { to: '/profile', label: 'Profile', icon: 'user' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Home', icon: 'home' },
  { to: '/leads', label: 'Leads', icon: 'leads' },
  { to: '/integrations', label: 'Integrations', icon: 'connect' },
  { to: '/activity', label: 'Activity', icon: 'activity' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

export default function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const handleLogout = () => {
    if (window.confirm("Log Out?\n\nYou'll need to sign in again to continue.")) {
      logout();
      navigate('/');
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-top">
          <div className="sidebar-logo">
            {collapsed
              ? <img src={icon} alt="UpgrateFlow" className="icon" />
              : <img src={logo} alt="UpgrateFlow" className="wordmark" />}
          </div>
          <button className="sidebar-collapse-btn" onClick={() => setCollapsed(v => !v)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Icon name="collapse" size={14} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <span className="label-text sidebar-section-label">Workspace</span>
          {PRIMARY_TABS.map(tab => (
            <NavLink key={tab.to} to={tab.to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Icon name={tab.icon} size={18} />
              <span className="sidebar-link-label">{tab.label}</span>
            </NavLink>
          ))}
          <span className="label-text sidebar-section-label">Account</span>
          {SECONDARY_TABS.map(tab => (
            <NavLink key={tab.to} to={tab.to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <Icon name={tab.icon} size={18} />
              <span className="sidebar-link-label">{tab.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <Avatar name={currentUser.name} size={34} />
            <div className="sidebar-user-info">
              <p className="sidebar-user-name">{currentUser.name}</p>
              <p className="sidebar-user-role">{currentUser.role}</p>
            </div>
            <div className="sidebar-user-actions">
              <button className="sidebar-icon-btn" aria-label="Log out" onClick={handleLogout}>
                <Icon name="logout" size={14} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-content">
        <div className="content-container">
          <div className="topbar">
            <button
              className="topbar-search"
              onClick={() => alert('Search\n\nDemo action — global search will be wired up with real data later.')}>
              <Icon name="search" size={16} />
              <span>Search leads, integrations…</span>
            </button>
            <div className="topbar-actions">
              <button className="topbar-icon-btn" aria-label="Notifications" onClick={() => navigate('/notifications')}>
                <Icon name="bell" size={18} />
                <span className="notif-dot" />
              </button>
              <div className="avatar-menu-wrap">
                <button className="avatar-menu-trigger" aria-label="Account menu" onClick={() => setMenuOpen(v => !v)}>
                  <Avatar name={currentUser.name} size={36} />
                  <Icon name="chevronDown" size={14} color={colors.textSecondary} />
                </button>
                {menuOpen ? (
                  <>
                    <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />
                    <div className="avatar-menu">
                      <div className="avatar-menu-header">
                        <p className="body-medium truncate-1">{currentUser.name}</p>
                        <p className="caption truncate-1">{currentUser.email}</p>
                      </div>
                      <button className="avatar-menu-item" onClick={() => navigate('/profile')}>
                        <Icon name="user" size={15} /> Profile
                      </button>
                      <button className="avatar-menu-item" onClick={() => navigate('/settings')}>
                        <Icon name="settings" size={15} /> Settings
                      </button>
                      <button className="avatar-menu-item danger" onClick={handleLogout}>
                        <Icon name="logout" size={15} /> Log out
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
          <div key={location.pathname} className="page-transition">
            <Outlet />
          </div>
        </div>
      </div>

      <nav className="bottom-nav">
        {MOBILE_TABS.map(tab => (
          <NavLink key={tab.to} to={tab.to} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <span className="bottom-nav-icon-wrap">
              <Icon name={tab.icon} size={19} />
            </span>
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
