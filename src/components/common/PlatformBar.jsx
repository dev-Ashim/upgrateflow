import { platformLabels } from '../../data/leadLabels';
import BrandLogo from '../integrations/BrandLogo';

export default function PlatformBar({ platform, count, maxCount, color }) {
  const widthPct = maxCount > 0 ? Math.max(6, (count / maxCount) * 100) : 0;
  return (
    <div className="platform-bar-row">
      <span className="platform-logo-chip">
        <BrandLogo brand={platform} size={16} />
      </span>
      <span className="caption platform-bar-label">{platformLabels[platform]}</span>
      <div className="platform-bar-track">
        <div className="platform-bar-fill" style={{ width: `${widthPct}%`, backgroundColor: color }} />
      </div>
      <span className="platform-bar-count">{count}</span>
    </div>
  );
}
