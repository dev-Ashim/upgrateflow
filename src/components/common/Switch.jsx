export default function Switch({ checked, onChange, ariaLabel }) {
  return (
    <label className="switch" aria-label={ariaLabel} onClick={e => e.stopPropagation()}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="switch-track">
        <span className="switch-thumb" />
      </span>
    </label>
  );
}
