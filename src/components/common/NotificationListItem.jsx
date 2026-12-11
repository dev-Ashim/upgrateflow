import Icon from './Icon';
import { colors } from '../../theme';

const STATUS_ICON = {
  success: 'check',
  warning: 'warning',
  error: 'close',
  neutral: 'bell',
};

const STATUS_COLOR = {
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  error: { fg: colors.error, bg: colors.errorSoft },
  neutral: { fg: colors.primary, bg: colors.primarySoft },
};

export default function NotificationListItem({ item }) {
  const tone = STATUS_COLOR[item.status];
  return (
    <div className={`item-row ${!item.isRead ? 'unread-row' : ''}`}>
      <div className="item-icon-wrap" style={{ backgroundColor: tone.bg }}>
        <Icon name={STATUS_ICON[item.status]} size={16} color={tone.fg} />
      </div>
      <div className="item-body">
        <div className="row-title-line">
          <p className="body-medium truncate-1">{item.title}</p>
          {!item.isRead ? <span className="unread-dot" /> : null}
        </div>
        <p className="caption truncate-2" style={{ marginTop: 2 }}>{item.description}</p>
        <p className="caption" style={{ marginTop: 6, color: colors.textTertiary }}>{item.timestampLabel}</p>
      </div>
    </div>
  );
}
