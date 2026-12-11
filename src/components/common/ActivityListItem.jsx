import Icon from './Icon';
import BrandLogo from '../integrations/BrandLogo';
import { colors } from '../../theme';
import { platformLabels } from '../../data/leadLabels';

const STATUS_ICON = {
  success: 'check',
  warning: 'warning',
  error: 'close',
  neutral: 'activity',
};

const STATUS_COLOR = {
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  error: { fg: colors.error, bg: colors.errorSoft },
  neutral: { fg: colors.primary, bg: colors.primarySoft },
};

export default function ActivityListItem({ event, onClick }) {
  const tone = STATUS_COLOR[event.status];
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`item-row ${onClick ? 'clickable' : ''}`} onClick={onClick}>
      <div className="item-icon-wrap" style={{ backgroundColor: tone.bg }}>
        <Icon name={STATUS_ICON[event.status]} size={16} color={tone.fg} />
      </div>
      <div className="item-body">
        <p className="body-medium truncate-1">{event.title}</p>
        <p className="caption truncate-2" style={{ marginTop: 2 }}>{event.description}</p>
        <div className="item-footer">
          <span className="label-text" style={{ textTransform: 'none', letterSpacing: 0 }}>{event.timestampLabel}</span>
          {event.platform ? (
            <span className="platform-tag">
              <BrandLogo brand={event.platform} size={11} />
              <span className="caption truncate-1">{platformLabels[event.platform]}</span>
            </span>
          ) : null}
        </div>
      </div>
      {onClick ? <Icon name="chevronRight" size={16} color={colors.textTertiary} /> : null}
    </Tag>
  );
}
