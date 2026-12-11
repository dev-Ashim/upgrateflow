import { useNavigate } from 'react-router-dom';
import { Avatar, Icon, ScreenHeader } from '../components/common';
import { colors } from '../theme';
import { currentUser } from '../data/user';
import { useAuth } from '../routes/AuthContext';

export default function ProfileScreen() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const firstName = currentUser.name.split(' ')[0];

  const rows = [
    { key: 'account', icon: 'user', label: 'My Account', onClick: () => alert('My Account\n\nDemo action — account editing is not implemented yet.') },
    { key: 'connected', icon: 'connect', label: 'Connected Accounts', onClick: () => navigate('/integrations') },
    { key: 'activity', icon: 'activity', label: 'Activity Summary', onClick: () => navigate('/activity') },
    { key: 'help', icon: 'info', label: 'Help & Support', onClick: () => navigate('/help') },
    { key: 'about', icon: 'shieldCheck', label: 'About UpgrateFlow', onClick: () => alert('About UpgrateFlow\n\nUpgrateFlow v0.0.1 — UI prototype build.') },
  ];

  const handleLogout = () => {
    if (window.confirm("Log Out?\n\nYou'll need to sign in again to continue.")) {
      logout();
      navigate('/');
    }
  };

  return (
    <div>
      <ScreenHeader title="Profile" rightIcon="settings" onRightPress={() => navigate('/settings')} />

      <div className="page-scroll narrow-page">
        <div className="profile-cover">
          <div className="profile-cover-row">
            <span className="profile-avatar-ring">
              <Avatar name={currentUser.name} size={72} round />
            </span>
            <div>
              <h2 className="h2">Hey, {firstName}</h2>
              <p className="caption" style={{ marginTop: 2 }}>{currentUser.email}</p>
              <div className="badge-row">
                <span className="pill-badge">
                  <Icon name="user" size={13} color={colors.textInverse} />
                  {currentUser.role}
                </span>
                <span className="pill-badge">
                  <Icon name="shieldCheck" size={13} color={colors.textInverse} />
                  {currentUser.organization}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="menu-card">
          {rows.map(row => (
            <button key={row.key} className="menu-row" onClick={row.onClick}>
              <div className="menu-icon-wrap">
                <Icon name={row.icon} size={16} color={colors.primary} />
              </div>
              <span className="body-text menu-label">{row.label}</span>
              <Icon name="chevronRight" size={16} color={colors.textSecondary} />
            </button>
          ))}
        </div>

        <button className="btn btn-outline-error btn-pill btn-block" style={{ marginBottom: 20 }} onClick={handleLogout}>
          <Icon name="logout" size={16} color={colors.error} />
          Log Out
        </button>

        <div className="demo-note-row" style={{ margin: '0 0 24px' }}>
          <Icon name="info" size={16} color={colors.textSecondary} />
          <p className="demo-note">This is a UI prototype — account data shown here is sample data, not a live session.</p>
        </div>
      </div>
    </div>
  );
}
