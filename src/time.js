import { config } from './config.js';

// Returns the current wall-clock in the office timezone as
// { date: 'YYYY-MM-DD', hm: 'HH:MM', minutes: <int>, isoWeekday: 1..7 }
export function nowInTz(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  const hour = parts.hour === '24' ? '00' : parts.hour; // guard for some engines
  const hm = `${hour}:${parts.minute}`;
  const map = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hm,
    minutes: Number(hour) * 60 + Number(parts.minute),
    isoWeekday: map[parts.weekday],
  };
}

export function hmToMinutes(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

// Accepts "8:00", "08:00", "8.00", "8 00" -> "08:00" or null if invalid.
export function normalizeTime(input) {
  const m = String(input).trim().match(/^(\d{1,2})[:.\s](\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}
