import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ClipboardCheck, Plus } from 'lucide-react';
import { can } from '../../lib/access';
import { useAction, useContent } from '../../lib/admin';
import { SCHEMAS } from '../../lib/contentSchema';
import { dayUTC, formatDate, formatDay, isoOf, monthGrid, monthKey, todayISO } from '../../lib/schedule';
import { call } from '../../lib/supabase';
import { Draft, History } from './Editor';
import { Dialog, Title, Waiting, danger, dark, input, plain } from './ui';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const { sessions: _sessions, ...settings } = SCHEMAS.schedule.fields;
const SETTINGS = { type: 'group', label: '', fields: settings };
const monthName = (key) => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(Math.floor(key / 12), key % 12, 1));

/** Adds or changes a session. `original` is null for a new one. */
const Session = ({ schedule, date, original, publish, team, onDone, onClose }) => {
  const recent = schedule.sessions.at(-1);
  const [form, setForm] = useState(original ?? { date, start: recent.start, end: recent.end, title: '', category: schedule.categories[0].id, track: recent.track });
  const [weeks, setWeeks] = useState(1);
  const [tell, setTell] = useState(false);
  const { busy, message, run } = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const others = schedule.sessions.filter((s) => s !== original);
  const save = (sessions, text, after) => run(async () => {
    await publish({ ...schedule, sessions: sessions.toSorted((a, b) => a.date.localeCompare(b.date)) });
    let done = text;
    try {
      await after?.();
    } catch (e) {
      done = `${text} The message to students was not sent: ${e.message}`;
    }
    onDone(done);
  });
  const submit = (e) => {
    e.preventDefault();
    const added = Array.from({ length: original ? 1 : weeks }, (_, i) => ({ ...form, date: isoOf(dayUTC(form.date) + i * 7 * 86400000) }));
    save([...others, ...added], original ? 'Session updated.' : `${added.length === 1 ? 'Session' : `${added.length} sessions`} added.`, tell && (() => call('admin_send', {
      p_users: null,
      p_body: `${original ? 'Session updated' : 'New session'}: ${form.title}\n${formatDate(form.date)}, ${form.start} to ${form.end} IST${added.length > 1 ? `, then weekly for ${added.length} weeks` : ''}`,
    })));
  };
  const remove = () => window.confirm(`Remove “${original.title}” from the calendar?`) && save(others, 'Session removed.');
  return (
    <Dialog title={original ? 'Edit session' : 'Add a session'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
        <label className="font-semibold sm:col-span-3">Title<input required maxLength={200} value={form.title} onChange={set('title')} className={input} /></label>
        <label className="font-semibold">Date<input required type="date" value={form.date} onChange={set('date')} className={input} /></label>
        <label className="font-semibold">Starts, IST<input required type="time" value={form.start} onChange={set('start')} className={input} /></label>
        <label className="font-semibold">Ends, IST<input required type="time" value={form.end} onChange={set('end')} className={input} /></label>
        <label className="font-semibold">Type<select value={form.category} onChange={set('category')} className={input}>{schedule.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label className="font-semibold sm:col-span-2">Track<input required maxLength={60} list="tracks" value={form.track} onChange={set('track')} className={input} /></label>
        <datalist id="tracks">{[...new Set(schedule.sessions.map((s) => s.track))].map((t) => <option key={t} value={t} />)}</datalist>
        {!original && (
          <label className="font-semibold sm:col-span-3">Repeat
            <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className={input}>{[1, 2, 3, 4, 6, 8, 12].map((n) => <option key={n} value={n}>{n === 1 ? 'Does not repeat' : `Weekly, ${n} times`}</option>)}</select>
          </label>
        )}
        {can(team, 'messages') && (
          <label className="flex min-h-11 items-center gap-3 sm:col-span-3"><input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} className="h-5 w-5 accent-cobalt" /> Send every student a message about it</label>
        )}
        {message && <p role="alert" className="font-semibold sm:col-span-3">{message}</p>}
        <div className="flex flex-wrap gap-3 sm:col-span-3">
          <button className={dark} disabled={busy}>{busy ? 'Publishing' : original ? 'Publish changes' : 'Publish session'}</button>
          {original && original.date <= todayISO() && can(team, 'attendance') && <Link to={`/admin/attendance/${original.date}`} className={plain}><ClipboardCheck size={17} /> Attendance</Link>}
          {original && <button type="button" className={danger} disabled={busy} onClick={remove}>Remove session</button>}
        </div>
      </form>
    </Dialog>
  );
};

const Calendar = ({ team }) => {
  const part = useContent('schedule');
  const today = todayISO();
  const [month, setMonth] = useState(() => monthKey(today));
  const [open, setOpen] = useState(null);
  const [message, setMessage] = useState(null);
  if (!part.ready) return <><Title>Calendar</Title><Waiting error={part.error} retry={part.reload} /></>;
  const schedule = part.value;
  const byDate = Object.fromEntries(schedule.sessions.map((s) => [s.date, s]));
  const show = (date) => { setMessage(null); setOpen({ date, original: byDate[date] ?? null }); };
  const coming = schedule.sessions.filter((s) => s.date >= today);
  const free = () => {
    let ms = dayUTC(today);
    while (byDate[isoOf(ms)]) ms += 86400000;
    return isoOf(ms);
  };
  return (
    <>
      <Title about="Choose a day to add or change its session. The calendar shows one session a day." actions={<button type="button" className={dark} onClick={() => show(free())}><Plus size={17} /> Add session</button>}>Calendar</Title>
      <p role="status" className="mb-4 font-semibold empty:hidden">{message}</p>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="h3 mr-auto text-2xl max-sm:basis-full" aria-live="polite">{monthName(month)}</h2>
        <button type="button" className={plain} onClick={() => setMonth(monthKey(today))}>Today</button>
        <button type="button" className={plain} aria-label="Previous month" onClick={() => setMonth(month - 1)}><ChevronLeft size={18} /></button>
        <button type="button" className={plain} aria-label="Next month" onClick={() => setMonth(month + 1)}><ChevronRight size={18} /></button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-sm text-muted">{DAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {monthGrid(Math.floor(month / 12), month % 12).map(({ iso, day, inMonth }) => {
          const s = byDate[iso];
          return (
            <button
              key={iso}
              type="button"
              onClick={() => show(iso)}
              aria-label={s ? `Edit ${s.title}, ${formatDate(iso)}` : `Add a session on ${formatDate(iso)}`}
              className={`flex min-h-14 min-w-0 flex-col rounded-xl p-2 text-left md:min-h-24 ${s ? 'bg-coral hover:bg-coral/75' : `bg-surface hover:bg-line ${inMonth ? '' : 'opacity-50'}`}`}
            >
              <span className={`tabular-nums ${iso === today ? 'font-bold underline decoration-cobalt decoration-2 underline-offset-4' : ''}`}>{day}</span>
              {s && <span className="mt-1 hidden w-full text-sm font-medium leading-tight [overflow-wrap:anywhere] md:line-clamp-3">{s.title}</span>}
            </button>
          );
        })}
      </div>

      <h2 className="h3 mb-2 mt-12">Coming up</h2>
      {!coming.length && <p className="text-muted">No sessions are planned. Add one and it appears on the site straight away.</p>}
      <ul>
        {coming.map((s) => (
          <li key={s.date} className="border-b border-line">
            <button type="button" onClick={() => show(s.date)} className="flex min-h-12 w-full flex-wrap items-baseline gap-x-6 py-2 text-left hover:underline">
              <span className="w-20 text-muted">{formatDay(s.date)}</span><span className="font-semibold">{s.title}</span><span className="text-muted">{s.start} to {s.end}</span>
            </button>
          </li>
        ))}
      </ul>

      <details className="mt-10 border-t border-line pt-4">
        <summary className="link">Calendar settings</summary>
        <div className="mt-2"><Draft part={part} schema={SETTINGS} /></div>
      </details>
      <History part={part} />
      {open && <Session schedule={schedule} {...open} publish={part.publish} team={team} onClose={() => setOpen(null)} onDone={(text) => { setOpen(null); setMessage(text); }} />}
    </>
  );
};

export default Calendar;
