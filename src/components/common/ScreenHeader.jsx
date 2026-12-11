import { useNavigate } from 'react-router-dom';
import Icon from './Icon';

export default function ScreenHeader({ title, subtitle, showBack, rightIcon, onRightPress, actionLabel, onAction }) {
  const navigate = useNavigate();
  return (
    <div className="page-header-row">
      {showBack ? (
        <button className="page-header-back" onClick={() => navigate(-1)} aria-label="Go back">
          <Icon name="chevronLeft" size={20} />
        </button>
      ) : null}
      <div className="page-header-titles">
        <h1 className="h1 truncate-1">{title}</h1>
        {subtitle ? <p className="caption" style={{ marginTop: 2 }}>{subtitle}</p> : null}
      </div>
      {actionLabel ? (
        <button className="btn btn-secondary btn-sm page-header-action" onClick={onAction}>
          {actionLabel}
        </button>
      ) : rightIcon ? (
        <button className="icon-btn page-header-action" onClick={onRightPress} aria-label={`${title} actions`}>
          <Icon name={rightIcon} size={18} />
        </button>
      ) : null}
    </div>
  );
}
