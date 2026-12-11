import { useState } from 'react';
import PlatformIcon from './PlatformIcon';
import Card from '../common/Card';
import Icon from '../common/Icon';
import ScreenHeader from '../common/ScreenHeader';
import SampleDataTag from '../common/SampleDataTag';
import { colors } from '../../theme';
import { allIntegrationDetails } from '../../data/extraIntegrations';

function formatCompact(value) {
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return `${value}`;
}

function StatCell({ label, value }) {
  return (
    <div className="stat-cell">
      <p className="h2 truncate-1" style={{ color: colors.primaryDark }}>{value}</p>
      <p className="caption truncate-1" style={{ marginTop: 2 }}>{label}</p>
    </div>
  );
}

export default function IntegrationDetailLayout({ brand, title }) {
  const stats = allIntegrationDetails[brand];
  const [connected, setConnected] = useState(stats.connected);
  const [syncing, setSyncing] = useState(false);

  const statusColor = connected ? colors.integrationStatus.connected : colors.integrationStatus.disconnected;

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => setSyncing(false), 900);
  };

  return (
    <div>
      <ScreenHeader title={title} subtitle="Integration details" showBack />
      <div className="page-scroll narrow-page">
        <SampleDataTag label="Demo integration data · for preview only" />

        <div className="integration-hero-card">
          <PlatformIcon platform={brand} size={72} />
          <h2 className="h2">{title}</h2>
          <div className="status-pill" style={{ backgroundColor: statusColor.bg }}>
            <span className="status-dot" style={{ width: 6, height: 6, backgroundColor: statusColor.fg }} />
            <span className="caption-medium" style={{ color: statusColor.fg }}>
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>

        <Card className="section-card">
          <p className="caption">Account</p>
          <p className="h3" style={{ marginTop: 4 }}>{stats.accountName}</p>
          <p className="caption" style={{ marginTop: 4 }}>ID: {stats.accountId}</p>
        </Card>

        <Card className="section-card">
          <p className="label-text" style={{ marginBottom: 12 }}>Lead volume</p>
          <div className="stat-row-grid">
            <StatCell label="Today" value={stats.today} />
            <StatCell label="Yesterday" value={stats.yesterday} />
            <StatCell label="Total" value={formatCompact(stats.total)} />
          </div>
        </Card>

        <Card className="section-card">
          <p className="label-text" style={{ marginBottom: 12 }}>Pipeline</p>
          <div className="stat-row-grid">
            <StatCell label="Worked" value={stats.workedOn} />
            <StatCell label="Pending" value={stats.pending} />
            <StatCell label="Converted" value={stats.converted} />
          </div>
        </Card>

        <Card className="section-card">
          <div className="sync-row">
            <div style={{ flex: 1, minWidth: 160 }}>
              <p className="caption">Last Sync</p>
              <p className="body-medium" style={{ marginTop: 2 }}>{stats.lastSyncLabel}</p>
            </div>
            <button className="btn btn-primary" onClick={handleSync} disabled={syncing}>
              <Icon name="sync" size={14} style={syncing ? { animation: 'spin 0.8s linear infinite' } : undefined} />
              {syncing ? 'Syncing…' : 'Sync Now'}
            </button>
          </div>
          <div className="health-row">
            <Icon name={stats.apiHealthy ? 'check' : 'warning'} size={15} color={stats.apiHealthy ? colors.success : colors.warning} />
            <span className="caption-medium" style={{ color: stats.apiHealthy ? colors.success : colors.warning }}>
              API Health: {stats.apiHealthy ? 'Healthy' : 'Needs attention'}
            </span>
          </div>
        </Card>

        {connected ? (
          <button
            className="btn btn-outline-error btn-block"
            onClick={() => {
              if (window.confirm(`Disconnect account?\n\nThis will stop syncing leads from ${title} (demo action only).`)) {
                setConnected(false);
              }
            }}>
            Disconnect Account
          </button>
        ) : (
          <button className="btn btn-primary btn-block" onClick={() => setConnected(true)}>
            Connect Account
          </button>
        )}
      </div>
    </div>
  );
}
