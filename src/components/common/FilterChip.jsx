export default function FilterChip({ label, active, onClick }) {
  return (
    <button className={`chip ${active ? 'active' : ''}`} onClick={onClick} aria-pressed={!!active}>
      {label}
    </button>
  );
}
