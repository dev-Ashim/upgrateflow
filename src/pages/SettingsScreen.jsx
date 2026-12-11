import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Icon, ScreenHeader, SectionHeader, Switch } from '../components/common';
import { colors } from '../theme';
import { currentUser } from '../data/user';
import { useAuth } from '../routes/AuthContext';

function Row({ label, value }) {
  return (
    <div className="list-row">
      <span className="body-text">{label}</span>
      <span className="body-medium text-secondary">{value}</span>
    </div>
  );
}

function ToggleRow({ label, description, value, onChange }) {
  return (
    <div className="list-row">
      <div style={{ flex: 1, marginRight: 12 }}>
        <p className="body-text">{label}</p>
        <p className="caption" style={{ marginTop: 2 }}>{description}</p>
      </div>
      <Switch checked={value} onChange={onChange} ariaLabel={label} />
    </div>
  );
}

export default function SettingsScreen() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [newLeadAlerts, setNewLeadAlerts] = useState(true);
  const [syncAlerts, setSyncAlerts] = useState(true);
  const [weeklySummary, setWeeklySummary] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);

  return (
    <div>
      <ScreenHeader title="Settings" showBack />
      <div className="page-scroll narrow-page">
        <div className="profile-cover">
          <div className="profile-cover-row">
            <span className="profile-avatar-ring">
              <Avatar name={currentUser.name} size={60} round />
            </span>
            <div>
              <h2 className="h2">{currentUser.name}</h2>
              <p className="caption" style={{ marginTop: 2 }}>{currentUser.email}</p>
              <div className="badge-row">
                <span className="pill-badge">
                  <Icon name="user" size={12} color={colors.textInverse} />
                  {currentUser.role}
                </span>
              </div>
            </div>
          </div>
        </div>

        <SectionHeader title="Organization" />
        <div className="menu-card">
          <Row label="Organization" value={currentUser.organization} />
          <Row label="Allowed domains" value="upgrate.in, upgrateflow.com" />
        </div>

        <SectionHeader title="Notification preferences" />
        <div className="menu-card">
          <ToggleRow label="New lead alerts" description="Get notified when a new lead arrives" value={newLeadAlerts} onChange={setNewLeadAlerts} />
          <ToggleRow label="Sync & connection alerts" description="Get notified about integration issues" value={syncAlerts} onChange={setSyncAlerts} />
          <ToggleRow label="Weekly summary" description="A digest of lead activity each week" value={weeklySummary} onChange={setWeeklySummary} />
        </div>

        <SectionHeader title="App information" />
        <div className="menu-card">
          <Row label="Version" value="0.0.1 (UI prototype)" />
          <Row label="Build" value="Frontend demo phase" />
        </div>

        <SectionHeader title="Help & support" />
        <div className="menu-card">
          <button className="list-row" style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }} onClick={() => navigate('/help')}>
            <span className="body-text">Contact support</span>
            <Icon name="chevronRight" size={16} color={colors.textSecondary} />
          </button>
        </div>

        <button className="btn btn-outline-error btn-pill btn-block" style={{ marginBottom: 20 }} onClick={() => setLogoutVisible(true)}>
          <Icon name="logout" size={16} color={colors.error} />
          Log out
        </button>

        <div className="demo-note-row" style={{ margin: 0, marginBottom: 24 }}>
          <Icon name="info" size={16} color={colors.textSecondary} />
          <p className="demo-note">This is a UI prototype — preferences shown here are sample data and reset on reload.</p>
        </div>
      </div>

      {logoutVisible ? (
        <div className="modal-backdrop" onClick={() => setLogoutVisible(false)}>
          <div className="modal-sheet" onClick={e => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <div style={{ width: 40, height: 40, borderRadius: 20, background: colors.errorSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <Icon name="logout" size={20} color={colors.error} />
            </div>
            <h3 className="h3">Log out of UpgrateFlow?</h3>
            <p className="body-text text-secondary" style={{ marginTop: 8 }}>You'll need to sign in again with your company email to continue.</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20, gap: 8 }}>
              <button className="btn btn-secondary" onClick={() => setLogoutVisible(false)}>Cancel</button>
              <button
                className="btn"
                style={{ background: colors.error, color: colors.textInverse }}
                onClick={() => {
                  setLogoutVisible(false);
                  logout();
                  navigate('/');
                }}>
                Log out
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
