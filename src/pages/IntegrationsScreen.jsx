import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, ScreenHeader, SampleDataTag, Switch } from '../components/common';
import { PlatformIcon, BrandLogo } from '../components/integrations';
import { colors } from '../theme';
import { integrationDetails } from '../data/integrations';
import { allIntegrationDetails, NEW_BRAND_ORDER, newBrandLabels } from '../data/extraIntegrations';
import { platformLabels } from '../data/leadLabels';

const PLATFORM_ORDER = ['facebook', 'instagram', 'whatsapp', 'linkedin', 'googleAds'];

export default function IntegrationsScreen() {
  const navigate = useNavigate();
  const [toggles, setToggles] = useState(() =>
    PLATFORM_ORDER.reduce((acc, key) => ({ ...acc, [key]: integrationDetails[key].connected }), {}),
  );

  const connectedCount = PLATFORM_ORDER.filter(p => toggles[p]).length + NEW_BRAND_ORDER.filter(b => allIntegrationDetails[b].connected).length;
  const totalCount = PLATFORM_ORDER.length + NEW_BRAND_ORDER.length;

  return (
    <div>
      <ScreenHeader title="Integrations" subtitle={`${connectedCount} of ${totalCount} platforms connected`} />

      <div className="page-scroll">
        <SampleDataTag label="Demo integration data · for preview only" />

        <h3 className="h3" style={{ marginTop: 20, marginBottom: 4 }}>Primary lead channels</h3>
        <p className="caption" style={{ marginBottom: 16 }}>Your core connected platforms, with live-style stats.</p>

        <div className="primary-integrations-grid">
          {PLATFORM_ORDER.map(platform => {
            const stats = integrationDetails[platform];
            const connected = toggles[platform];
            return (
              <div key={platform} className="integration-feature-card" onClick={() => navigate(`/integrations/${platform}`)}>
                <div className="integration-feature-top">
                  <PlatformIcon platform={platform} size={44} />
                  <Switch
                    checked={connected}
                    onChange={value => setToggles(prev => ({ ...prev, [platform]: value }))}
                    ariaLabel={`Toggle ${platformLabels[platform]}`}
                  />
                </div>

                <p className="body-medium">{platformLabels[platform]}</p>
                <div className="integration-status-line">
                  <span className="status-dot" style={{ width: 6, height: 6, backgroundColor: connected ? colors.success : colors.textTertiary }} />
                  <span className="caption">{connected ? 'Connected' : 'Disconnected'}</span>
                </div>

                <div className="integration-feature-stats">
                  <div className="integration-feature-stat">
                    <p className="value">{stats.today}</p>
                    <p className="caption">Today</p>
                  </div>
                  <div className="integration-feature-stat">
                    <p className="value">{stats.total.toLocaleString('en-US')}</p>
                    <p className="caption">All time</p>
                  </div>
                  <div className="integration-feature-stat">
                    <p className="value">{stats.converted}</p>
                    <p className="caption">Converted</p>
                  </div>
                </div>

                <div className="integration-feature-footer">
                  <span className="caption">{connected ? `Synced ${stats.lastSyncLabel}` : 'Tap to reconnect'}</span>
                  <Icon name="chevronRight" size={16} color={colors.textTertiary} />
                </div>
              </div>
            );
          })}
        </div>

        <h3 className="h3" style={{ marginBottom: 4 }}>More lead sources</h3>
        <p className="caption" style={{ marginBottom: 16 }}>Additional platforms available to connect.</p>

        <div className="sources-grid" style={{ marginBottom: 24 }}>
          {NEW_BRAND_ORDER.map(brand => {
            const stats = allIntegrationDetails[brand];
            const connected = stats.connected;
            return (
              <button key={brand} className="source-card" onClick={() => navigate(`/integrations/${brand}`)}>
                <div className="source-card-top">
                  <BrandLogo brand={brand} size={30} />
                  {connected ? (
                    <span className="status-dot" style={{ backgroundColor: colors.success }} />
                  ) : null}
                </div>
                <div>
                  <p className="body-medium truncate-1">{newBrandLabels[brand]}</p>
                  <p className="caption" style={{ color: connected ? colors.success : colors.textTertiary, marginTop: 2 }}>
                    {connected ? `${stats.today} today` : 'Tap to connect'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
