import { useMemo, useState } from 'react';
import { Card, FilterChip, MiniBarChart, ScreenHeader, SampleDataTag, SectionHeader } from '../components/common';
import { PlatformIcon } from '../components/integrations';
import { colors } from '../theme';
import { dashboardByFilter } from '../data/dashboard';
import { platformLabels } from '../data/leadLabels';

const TABS = ['Overview', 'Sources', 'Conversion'];

const weekly = dashboardByFilter.last7;
const totalPlatformLeads = weekly.platformBreakdown.reduce((sum, item) => sum + item.count, 0);
const conversionRate = Math.round((weekly.converted / weekly.totalLeads) * 100);

const RING_RADIUS = 60;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function AnalyticsScreen() {
  const [tab, setTab] = useState('Overview');

  const sources = useMemo(
    () =>
      [...weekly.platformBreakdown]
        .sort((a, b) => b.count - a.count)
        .map(item => ({
          ...item,
          pct: totalPlatformLeads > 0 ? Math.round((item.count / totalPlatformLeads) * 1000) / 10 : 0,
        })),
    [],
  );

  const dashOffset = RING_CIRCUMFERENCE - (conversionRate / 100) * RING_CIRCUMFERENCE;

  return (
    <div>
      <ScreenHeader title="Analytics" subtitle="Last 7 days" />
      <div className="page-scroll">
        <SampleDataTag label="Demo analytics · for preview only" />

        <div className="tab-row">
          {TABS.map(t => (
            <FilterChip key={t} label={t} active={tab === t} onClick={() => setTab(t)} />
          ))}
        </div>

        <div className={tab !== 'Conversion' ? 'analytics-grid' : ''}>
          <div>
            {tab !== 'Sources' ? (
              <Card className="ring-card" style={{ marginBottom: tab === 'Overview' ? 16 : 0 }}>
                <div className="ring-wrap">
                  <svg width="136" height="136" viewBox="0 0 136 136">
                    <circle cx="68" cy="68" r={RING_RADIUS} fill="none" stroke={colors.border} strokeWidth="10" />
                    <circle
                      cx="68"
                      cy="68"
                      r={RING_RADIUS}
                      fill="none"
                      stroke={colors.primary}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <span className="ring-value">{conversionRate}%</span>
                </div>
                <p className="caption" style={{ marginTop: 8 }}>Conversion Rate</p>
                <p className="label-text" style={{ marginTop: 2 }}>
                  {weekly.converted} of {weekly.totalLeads} leads converted this week
                </p>
              </Card>
            ) : null}

            {tab !== 'Conversion' ? (
              <Card className="section-card" style={{ marginBottom: 0 }}>
                <SectionHeader title="Top sources" />
                {sources.map((source, index) => (
                  <div key={source.platform} className="source-row">
                    <span className="source-rank">{index + 1}</span>
                    <PlatformIcon platform={source.platform} size={32} />
                    <span className="body-text truncate-1" style={{ flex: 1 }}>{platformLabels[source.platform]}</span>
                    <span className="body-medium" style={{ color: colors.primaryDark }}>{source.pct}%</span>
                  </div>
                ))}
              </Card>
            ) : null}
          </div>

          {tab !== 'Conversion' ? (
            <Card className="section-card" style={{ marginBottom: 0 }}>
              <SectionHeader title="Leads by day" />
              <MiniBarChart data={weekly.hourlyActivity} />
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
