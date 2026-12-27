import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SpikeTrain from '../components/SpikeTrain';
import { loadAttendance } from '../lib/access';
import {
  categories, sessions, isPast, nextSession, todayISO, monthGrid, monthKey, planningNote,
  formatDate, formatDay, formatWeekday, FIRST_MONTH, LAST_MONTH,
} from '../lib/schedule';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOT = { intro: 'bg-sun', python: 'bg-cobalt', 'ai-ml': 'bg-coral', 'case-study': 'bg-mint' };
const dotOf = (category) => DOT[category] ?? 'bg-pink';
const byDate = Object.fromEntries(sessions.map((s) => [s.date, s]));
const monthName = (key, opts = { month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(Date.UTC(Math.floor(key / 12), key % 12, 1));

const clampMonth = (key) => Math.min(LAST_MONTH, Math.max(FIRST_MONTH, key));
const YEARS = Array.from(
  { length: Math.floor(LAST_MONTH / 12) - Math.floor(FIRST_MONTH / 12) + 1 },
  (_, i) => Math.floor(FIRST_MONTH / 12) + i,
);
const countIn = (key) => sessions.filter((s) => monthKey(s.date) === key).length;

/** Year switch and twelve months. The number shows how many sessions a month holds. */
const MonthPicker = ({ month, setMonth }) => {
  const year = Math.floor(month / 12);
  const thisMonth = monthKey(todayISO());
  return (
    <div className="mb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="seg" role="group" aria-label="Year">
          {YEARS.map((y) => (
            <button key={y} type="button" aria-pressed={y === year} onClick={() => y !== year && setMonth(clampMonth(y * 12 + (y > year ? 0 : 11)))}>
              {y}
            </button>
          ))}
        </div>
        {month !== clampMonth(thisMonth) && (
          <button type="button" className="link" onClick={() => setMonth(clampMonth(thisMonth))}>Go to today</button>
        )}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12" role="group" aria-label={`Months of ${year}`}>
        {Array.from({ length: 12 }, (_, i) => year * 12 + i).map((key) => {
          const count = countIn(key);
          return (
            <button
              key={key}
              type="button"
              disabled={key < FIRST_MONTH || key > LAST_MONTH}
              aria-pressed={key === month}
              aria-label={`${monthName(key)}, ${count} ${count === 1 ? 'session' : 'sessions'}`}
              onClick={() => setMonth(key)}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-default disabled:bg-transparent disabled:text-edge ${
                key === month ? 'bg-coral' : 'bg-surface text-muted enabled:hover:bg-line enabled:hover:text-ink'
              }`}
            >
              <span className={key === thisMonth ? 'underline decoration-cobalt decoration-2 underline-offset-4' : ''}>
                {monthName(key, { month: 'short' })}
              </span>
              {count > 0 && <span className={`text-sm ${key === month ? '' : 'font-bold text-cobalt'}`}>{count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Month = ({ month, setMonth, selected, onSelect, attended }) => {
  const today = todayISO();
  const step = 'flex h-11 w-11 items-center justify-center rounded-full border border-edge transition-colors enabled:hover:bg-ink enabled:hover:text-white disabled:opacity-35 disabled:cursor-default';
  return (
    <section>
      <MonthPicker month={month} setMonth={setMonth} />
      <div className="flex items-center justify-between gap-4">
        <h2 className="h2" aria-live="polite">{monthName(month)}</h2>
        <div className="flex gap-2">
          <button type="button" className={step} disabled={month <= FIRST_MONTH} onClick={() => setMonth(month - 1)} aria-label="Previous month"><ChevronLeft /></button>
          <button type="button" className={step} disabled={month >= LAST_MONTH} onClick={() => setMonth(month + 1)} aria-label="Next month"><ChevronRight /></button>
        </div>
      </div>
      {!countIn(month) && <p className="mt-3 text-muted">No sessions scheduled this month{month >= monthKey(today) ? ' yet' : ''}.</p>}
      <div className="mt-8 grid grid-cols-7 gap-1 text-center text-sm text-muted md:gap-2 md:text-left">
        {DAYS.map((d) => <div key={d} className="pb-1 md:px-3">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1 md:gap-2">
        {monthGrid(Math.floor(month / 12), month % 12).map(({ iso, day, inMonth }) => {
          const s = byDate[iso];
          const base = 'flex min-h-16 min-w-0 flex-col items-center gap-1.5 rounded-xl p-2 md:min-h-32 md:items-start md:p-3';
          const number = (
            <span className={`text-lg leading-none tabular-nums ${s ? 'font-bold' : ''} ${iso === today ? 'underline decoration-cobalt decoration-2 underline-offset-4' : ''}`}>
              {day}
              {!inMonth && s && <span className="text-sm font-medium"> {formatDay(iso).split(' ')[1]}</span>}
            </span>
          );
          if (!s) return <div key={iso} className={`${base} ${inMonth ? 'bg-surface text-muted' : 'text-edge'}`}>{number}</div>;
          return (
            <button
              key={iso}
              type="button"
              aria-pressed={selected === s.id}
              aria-label={`${formatDate(iso)}: ${s.title}${iso in attended ? `. ${attended[iso] ? 'You attended' : 'You were absent'}` : ''}`}
              onClick={() => onSelect(s.id)}
              className={`${base} text-left transition-colors ${selected === s.id ? 'bg-coral' : 'bg-line hover:bg-edge/40'}`}
            >
              {number}
              <span className="flex h-4 items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${selected === s.id ? 'bg-ink' : dotOf(s.category)}`} />
                {iso in attended && (attended[iso] ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />)}
              </span>
              <span className="hidden w-full text-sm font-medium leading-tight [overflow-wrap:anywhere] md:line-clamp-3">{s.title}</span>
            </button>
          );
        })}
      </div>
      {Object.keys(attended).length > 0 && (
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-muted">
          <span className="flex items-center gap-1.5"><Check size={16} strokeWidth={3} aria-hidden="true" /> You attended</span>
          <span className="flex items-center gap-1.5"><X size={16} strokeWidth={3} aria-hidden="true" /> You were absent</span>
        </p>
      )}
    </section>
  );
};

const CalendarPage = () => {
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState('all');
  const [listYear, setListYear] = useState(null);
  const [attended, setAttended] = useState({}); // date: whether the signed-in student was there
  useEffect(() => {
    loadAttendance().then((classes) => setAttended(Object.fromEntries(classes.map((c) => [c.day, c.present]))));
  }, []);
  const next = nextSession();
  const selected = sessions.find((s) => s.id === params.get('session')) ?? next ?? sessions.at(-1);
  // Null means "follow the selected session"; the arrows override it.
  const [browsed, setBrowsed] = useState(null);
  const fallback = params.get('session') || next ? monthKey(selected.date) : clampMonth(monthKey(todayISO()));
  const month = browsed ?? fallback;

  const select = (id) => {
    // Keep the visible month if the session already shows in it (31 Aug sits in September's first week).
    const visible = monthGrid(Math.floor(month / 12), month % 12).some((d) => d.iso === id);
    setBrowsed(visible ? month : monthKey(id));
    setParams({ session: id }, { replace: true, preventScrollReset: true });
  };

  const tabs = [{ id: 'all', label: 'All sessions' }, ...categories.filter((c) => c.id !== 'intro')];
  const year = listYear ?? Number(selected.date.slice(0, 4));
  const list = sessions.filter((s) => s.date.startsWith(`${year}`) && (filter === 'all' || s.category === filter));

  return (
    <>
      <PageHeader title="Session calendar" region="calendar">
        {next ? (
          <p>Next up: {next.title}, {formatDate(next.date)}, {next.time}.</p>
        ) : (
          <p>The {monthName(monthKey(sessions.at(-1).date))} season is complete. {planningNote()}</p>
        )}
      </PageHeader>

      <section className="px-2 pt-3 sm:px-3">
        <div className="tile bg-surface">
          <SpikeTrain selected={selected.id} onSelect={select} />
          <div className="mt-8 grid gap-4 md:grid-cols-[1fr_auto] md:items-end" aria-live="polite">
            <div>
              <p>{formatWeekday(selected.date)}, {formatDay(selected.date)} {selected.date.slice(0, 4)}, {selected.track}</p>
              <h2 className="h2 mt-1">{selected.title}</h2>
              {selected.date in attended && (
                <p className={`mt-3 inline-flex items-center gap-2 rounded-xl px-3 py-1 font-semibold ${attended[selected.date] ? 'bg-mint' : 'bg-line'}`}>
                  {attended[selected.date] ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}
                  {attended[selected.date] ? 'You attended this class' : 'You were absent from this class'}
                </p>
              )}
            </div>
            <p className="flex items-center gap-2 text-lg font-semibold">
              <Clock size={20} aria-hidden="true" /> {selected.time}
              {isPast(selected) && <span className="font-normal">(completed)</span>}
            </p>
          </div>
        </div>
      </section>

      <div className="wrap py-16 md:py-24">
        <Month month={month} setMonth={setBrowsed} selected={selected.id} onSelect={select} attended={attended} />

        <section className="mt-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="h2">Session curriculum</h2>
              <p className="mt-3 text-muted">Detailed topics for each session. All times are IST.</p>
            </div>
            <div className="flex flex-wrap gap-3">
            <div className="seg" role="group" aria-label="Curriculum year">
              {YEARS.map((y) => (
                <button key={y} type="button" aria-pressed={y === year} onClick={() => setListYear(y)}>{y}</button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="Filter sessions">
              {tabs.map((t) => (
                <button key={t.id} type="button" aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}>{t.label}</button>
              ))}
            </div>
            </div>
          </div>
          <ol className="mt-10">
            {list.map((s) => (
              <li key={s.id} className="grid gap-x-8 gap-y-1 border-t border-line py-6 lg:grid-cols-[11rem_minmax(0,1fr)_9rem_13rem] lg:items-baseline">
                <span className="text-muted">{formatDate(s.date)}</span>
                <span className="text-xl font-semibold">{s.title}</span>
                <span className="flex items-center gap-2 text-muted"><span className={`h-2.5 w-2.5 rounded-full ${dotOf(s.category)}`} />{s.track}</span>
                <span className="text-muted lg:text-right">{s.time}</span>
              </li>
            ))}
            {!list.length && (
              <li className="border-t border-line py-10 text-muted">
                No {filter === 'all' ? '' : `${categories.find((c) => c.id === filter).label} `}sessions are scheduled for {year} yet.
              </li>
            )}
          </ol>
        </section>
      </div>
    </>
  );
};

export default CalendarPage;
