export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function toHHMM(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function isValidHHMM(s) {
  if (typeof s !== 'string') return false;
  const m = /^(\d{2}):(\d{2})$/.exec(s);
  if (!m) return false;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

