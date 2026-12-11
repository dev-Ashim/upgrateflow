export default function Badge({ label, fg, bg }) {
  return (
    <span className="badge truncate-1" style={{ backgroundColor: bg, color: fg }}>
      {label}
    </span>
  );
}
