import Icon from './Icon';
import { colors } from '../../theme';

export default function StatTile({ icon, value, label, tint = colors.primary, trend, trendDirection = 'up', onClick }) {
  const Tag = onClick ? 'button' : 'div';
  const trendColor = trendDirection === 'down' ? colors.error : colors.success;
  return (
    <Tag className="stat-tile" onClick={onClick}>
      <div className="stat-tile-top">
        <div className="stat-tile-icon" style={{ backgroundColor: tint + '16' }}>
          <Icon name={icon} size={18} color={tint} />
        </div>
        {trend ? (
          <span className="stat-tile-trend" style={{ color: trendColor }}>
            <Icon name={trendDirection === 'down' ? 'trendDown' : 'trendUp'} size={12} color={trendColor} />
            {trend}
          </span>
        ) : null}
      </div>
      <p className="stat-tile-value truncate-1">{value}</p>
      <p className="caption truncate-2">{label}</p>
    </Tag>
  );
}
