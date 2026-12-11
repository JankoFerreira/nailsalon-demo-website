/** Date helpers that always work in South African time (UTC+2, no daylight saving). */

const SAST_OFFSET_MIN = 120;

export function nowSast() {
  const d = new Date(Date.now() + SAST_OFFSET_MIN * 60_000);
  const date = d.toISOString().slice(0, 10);
  const minutes = d.getUTCHours() * 60 + d.getUTCMinutes();
  return { date, minutes };
}

export const todaySast = () => nowSast().date;

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const fmtTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const dayShort = (date: string) => DAY[weekday(date)];
export const dayLong = (date: string) => DAY_LONG[weekday(date)];
export const dayNames = DAY;
export const dayNamesLong = DAY_LONG;

export function fmtDate(date: string, withDay = true) {
  const [y, m, d] = date.split('-').map(Number);
  const text = `${d} ${MONTH[m - 1]} ${y}`;
  return withDay ? `${dayShort(date)}, ${text}` : text;
}

export const fmtDuration = (min: number) =>
  min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ''}`;

export const fmtPrice = (rand: number, from = false) => `${from ? 'from ' : ''}R${rand.toLocaleString('en-ZA')}`;

export const isValidDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`));
