import Avatar from './Avatar';
import Badge from './Badge';
import Icon from './Icon';
import BrandLogo from '../integrations/BrandLogo';
import { colors } from '../../theme';
import { formatCurrency } from '../../data/leads';
import { platformLabels, statusLabels } from '../../data/leadLabels';

export default function LeadCard({ lead, onClick }) {
  const status = colors.status[lead.status];
  return (
    <button className="lead-card" onClick={onClick}>
      <div className="lead-card-top">
        <Avatar name={lead.name} size={44} />
        <div className="lead-card-identity">
          <p className="body-medium truncate-1">{lead.name}</p>
          <p className="caption truncate-1" style={{ marginTop: 2 }}>{lead.company}</p>
        </div>
        <p className="h3" style={{ color: colors.primaryDark }}>{formatCurrency(lead.value)}</p>
      </div>

      <div className="lead-card-meta">
        <div className="lead-card-meta-item">
          <BrandLogo brand={lead.platform} size={13} />
          <span className="caption truncate-1">{platformLabels[lead.platform]}</span>
        </div>
        <div className="lead-card-meta-item">
          <Icon name="calendar" size={13} color={colors.textSecondary} />
          <span className="caption">{lead.lastActivityLabel}</span>
        </div>
        <div className="lead-card-meta-item">
          <Icon name="trendUp" size={13} color={colors.textSecondary} />
          <span className="caption">{lead.score}%</span>
        </div>
      </div>

      <div className="lead-card-bottom">
        <Badge label={statusLabels[lead.status]} fg={status.fg} bg={status.bg} />
        <span className="caption">Assigned to {lead.assignedTo}</span>
      </div>
    </button>
  );
}
