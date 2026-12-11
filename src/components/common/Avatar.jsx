const PALETTE = ['#0B6B4F', '#2A5FD6', '#6A4AA3', '#B07A1E', '#C13C76', '#0A66C2', '#157A52'];

function initialsOf(name) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

function colorForName(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function Avatar({ name, size = 44, round = false }) {
  const bg = colorForName(name);
  return (
    <div
      className={`avatar ${round ? 'round' : ''}`}
      style={{ width: size, height: size, backgroundColor: bg, fontSize: size * 0.36 }}
      aria-label={`${name} avatar`}>
      {initialsOf(name)}
    </div>
  );
}
