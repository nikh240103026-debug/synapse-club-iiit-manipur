import { content } from './content';

const { schedule: data } = content;

const DAY = 86400000;
const at = (date, time) => new Date(`${date}T${time}:00+05:30`);
// Calendar days are handled as UTC midnights so they never shift with the visitor's timezone.
export const dayUTC = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);

const fmt = (options) => {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options });
  return (iso) => f.format(dayUTC(iso));
};
export const formatDay = fmt({ day: 'numeric', month: 'short' });
export const formatDate = fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const formatWeekday = fmt({ weekday: 'long' });

const clock = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export const categories = data.categories;
export const sessions = data.sessions
  .map((s) => ({
    ...s,
    id: s.date,
    startsAt: at(s.date, s.start),
    endsAt: at(s.date, s.end),
    time: `${clock(s.start)} – ${clock(s.end)}`,
  }))
  .sort((a, b) => a.startsAt - b.startsAt);

export const isPast = (session) => session.endsAt.getTime() < Date.now();
export const nextSession = () => sessions.find((s) => !isPast(s)) ?? null;

/** Months are counted as year * 12 + month (0-based), so stepping across years is plain arithmetic. */
export const monthKey = (iso) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
export const FIRST_MONTH = monthKey(sessions[0].date);
export const LAST_MONTH = Math.max(monthKey(data.calendarEnd), monthKey(sessions.at(-1).date));

/**
 * Runs of sessions short enough to read on one timeline.
 * A new season starts after a three-week break, or once a run passes 45 days.
 */
const seasons = sessions.reduce((all, s) => {
  const run = all.at(-1);
  const day = dayUTC(s.date);
  if (run && day - dayUTC(run.at(-1).date) <= 21 * DAY && day - dayUTC(run[0].date) <= 45 * DAY) run.push(s);
  else all.push([s]);
  return all;
}, []);
export const seasonOf = (id) => seasons.find((run) => run.some((s) => s.id === id)) ?? seasons.at(-1);

/** What to tell visitors when nothing is coming up. */
export const planningNote = () => {
  const lastYear = Math.floor(LAST_MONTH / 12);
  const year = Math.min(lastYear, Math.max(Number(sessions.at(-1).date.slice(0, 4)) + 1, Number(todayISO().slice(0, 4))));
  return `The ${year} schedule is being planned. Dates will appear here as they are confirmed.`;
};

/** Today in the club's timezone, as YYYY-MM-DD. */
export const todayISO = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

/** Monday-first weeks covering a month. `month` is 0-based. */
export const monthGrid = (year, month) => {
  const first = Date.UTC(year, month, 1);
  const lead = (new Date(first).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => {
    const ms = first + (i - lead) * DAY;
    return { iso: isoOf(ms), day: new Date(ms).getUTCDate(), inMonth: new Date(ms).getUTCMonth() === month };
  });
};
