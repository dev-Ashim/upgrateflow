import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  FilterChip,
  Icon,
  MiniBarChart,
  PlatformBar,
  SampleDataTag,
  SectionHeader,
  StatTile,
  AlertBanner,
  ActivityListItem,
} from '../components/common';
import { colors } from '../theme';
import { currentUser } from '../data/user';
import { dashboardByFilter, dateFilterLabels } from '../data/dashboard';
import { recentActivity } from '../data/activity';
import { integrationAlerts, integrationDetails } from '../data/integrations';
import { sampleLeads } from '../data/leads';

const DATE_FILTERS = ['today', 'yesterday', 'last7', 'last30', 'custom'];
const topInsightLead = [...sampleLeads].sort((a, b) => b.score - a.score)[0];

export default function DashboardScreen() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('today');
  const snapshot = dashboardByFilter[activeFilter];
  const maxPlatformCount = Math.max(...snapshot.platformBreakdown.map(p => p.count));
  const healthPct = Math.round((snapshot.connectedIntegrations / snapshot.totalIntegrations) * 100);

  return (
    <div>
      <div className="greeting-row">
        <div>
          <SampleDataTag />
          <h1 className="h1" style={{ marginTop: 6 }}>Welcome back, {currentUser.name.split(' ')[0]}</h1>
          <p className="body-text text-secondary" style={{ marginTop: 4 }}>
            Here's what's happening with your leads right now.
          </p>
        </div>
      </div>

      <div className="hscroll" style={{ marginBottom: 20 }}>
        {DATE_FILTERS.map(key => (
          <FilterChip key={key} label={dateFilterLabels[key]} active={activeFilter === key} onClick={() => setActiveFilter(key)} />
        ))}
      </div>

      <div className="page-scroll dashboard-grid">
        <div className="dashboard-main">
          <button className="insight-banner" onClick={() => navigate(`/leads/${topInsightLead.id}`)}>
            <div className="insight-icon-wrap">
              <Icon name="sparkles" size={20} color="#fff" />
            </div>
            <div style={{ flex: 1 }}>
              <p className="label-text">Smart insight</p>
              <p className="body-medium" style={{ marginTop: 4 }}>
                Contact {topInsightLead.name} today — {topInsightLead.score}% chance of closing.
              </p>
            </div>
            <Icon name="arrowRight" size={18} color="#fff" />
          </button>

          <div className="stats-grid">
            <StatTile icon="leads" value={snapshot.totalLeads} label="Total leads" tint={colors.primary} onClick={() => navigate('/leads')} />
            <StatTile icon="check" value={snapshot.workedOn} label="Leads worked on" tint={colors.info} onClick={() => navigate('/leads')} />
            <StatTile icon="warning" value={snapshot.pending} label="Pending leads" tint={colors.warning} onClick={() => navigate('/leads')} />
            <StatTile icon="trendUp" value={snapshot.converted} label="Converted" tint={colors.success} onClick={() => navigate('/leads')} />
          </div>

          <Card className="section-card elevated">
            <SectionHeader title="Today's lead activity" />
            <MiniBarChart data={snapshot.hourlyActivity} />
          </Card>

          <Card className="section-card elevated">
            <SectionHeader title="Lead source performance" actionLabel="View Integrations" onAction={() => navigate('/integrations')} />
            {snapshot.platformBreakdown.map(item => (
              <PlatformBar key={item.platform} platform={item.platform} count={item.count} maxCount={maxPlatformCount} color={colors.platform[item.platform]} />
            ))}
          </Card>
        </div>

        <div className="dashboard-side">
          <Card className="section-card elevated">
            <div className="health-ring-row">
              <div className="health-ring" style={{ background: `conic-gradient(${colors.primary} 0% ${healthPct}%, ${colors.surfaceAlt} ${healthPct}% 100%)` }}>
                <div className="health-ring-inner">{healthPct}%</div>
              </div>
              <div style={{ flex: 1 }}>
                <h3 className="h3">Integration health</h3>
                <p className="caption" style={{ marginTop: 2 }}>
                  {snapshot.connectedIntegrations} of {snapshot.totalIntegrations} platforms connected
                </p>
                <button className="section-header-action" style={{ marginTop: 8 }} onClick={() => navigate('/integrations')}>
                  Manage <Icon name="arrowRight" size={12} />
                </button>
              </div>
            </div>
            <p className="caption" style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${colors.border}` }}>
              Last sync: {integrationDetails.facebook.lastSyncLabel}
            </p>
          </Card>

          {integrationAlerts.length > 0 ? (
            <Card className="section-card elevated">
              <SectionHeader title="Integration alerts" actionLabel="View all" onAction={() => navigate('/integrations')} />
              {integrationAlerts.map(alert => (
                <AlertBanner key={alert.id} message={alert.message} severity={alert.severity} />
              ))}
            </Card>
          ) : null}

          <Card className="section-card elevated" style={{ marginBottom: 0 }}>
            <SectionHeader title="Recent activity" actionLabel="View all" onAction={() => navigate('/activity')} />
            {recentActivity.slice(0, 3).map(event => (
              <ActivityListItem key={event.id} event={event} />
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
