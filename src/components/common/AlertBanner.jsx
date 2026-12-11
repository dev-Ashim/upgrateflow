import Icon from './Icon';
import { colors } from '../../theme';

export default function AlertBanner({ message, severity }) {
  const fg = severity === 'error' ? colors.error : colors.warning;
  const bg = severity === 'error' ? colors.errorSoft : colors.warningSoft;
  return (
    <div className="alert-banner" style={{ backgroundColor: bg }}>
      <Icon name="warning" size={16} color={fg} />
      <span className="caption-medium" style={{ color: fg }}>{message}</span>
    </div>
  );
}
