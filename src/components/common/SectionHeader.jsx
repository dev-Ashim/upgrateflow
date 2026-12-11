export default function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <div className="section-header">
      <h3 className="h3">{title}</h3>
      {actionLabel ? (
        <button className="section-header-action" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
