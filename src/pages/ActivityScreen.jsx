import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActivityListItem, FilterChip, Icon, ScreenHeader, SampleDataTag } from '../components/common';
import { colors } from '../theme';
import { recentActivity } from '../data/activity';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'leads', label: 'Leads' },
  { key: 'syncs', label: 'Syncs' },
  { key: 'alerts', label: 'Alerts' },
];

const FILTER_TYPES = {
  leads: ['lead_received', 'status_updated'],
  syncs: ['sync_completed', 'sync_failed'],
  alerts: ['integration_disconnected', 'reconnect_required'],
};

export default function ActivityScreen() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('all');

  const filteredActivity = useMemo(() => {
    if (activeFilter === 'all') return recentActivity;
    return recentActivity.filter(event => FILTER_TYPES[activeFilter].includes(event.type));
  }, [activeFilter]);

  const handleClick = event => {
    if (event.platform) {
      navigate(`/integrations/${event.platform}`);
      return;
    }
    if (event.type === 'lead_received' || event.type === 'status_updated') {
      navigate('/leads');
    }
  };

  return (
    <div>
      <ScreenHeader title="Activity" subtitle="Everything happening across your pipeline" />

      <SampleDataTag label="Demo activity feed · for preview only" />

      <div className="hscroll" style={{ margin: '16px 0' }}>
        {FILTERS.map(filter => (
          <FilterChip key={filter.key} label={filter.label} active={activeFilter === filter.key} onClick={() => setActiveFilter(filter.key)} />
        ))}
      </div>

      <div className="page-scroll narrow-page">
        {filteredActivity.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Icon name="activity" size={24} color={colors.textTertiary} /></div>
            <h3 className="h3">No activity here</h3>
            <p className="body-text" style={{ marginTop: 4 }}>Try a different filter.</p>
          </div>
        ) : (
          filteredActivity.map(item => (
            <ActivityListItem key={item.id} event={item} onClick={() => handleClick(item)} />
          ))
        )}
      </div>
    </div>
  );
}
