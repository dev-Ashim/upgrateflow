import Icon from './Icon';
import { colors } from '../../theme';

export default function SampleDataTag({ label = 'Demo data · for preview only' }) {
  return (
    <div className="demo-tag">
      <Icon name="sparkles" size={11} color={colors.accentDark} />
      <span className="label-text">{label}</span>
    </div>
  );
}
