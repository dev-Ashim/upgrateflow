export const num = n => Number(n).toLocaleString('en-IN');
export const inr = (n, digits = 2) =>
  `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const pct = (part, whole) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '0%');
export const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const uid = prefix => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const validUrl = v => {
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
};
