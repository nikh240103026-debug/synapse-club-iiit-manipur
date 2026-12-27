import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useAction, useLoad, useUnsaved } from '../../lib/admin';
import { classesFrom } from '../../lib/attendance';
import { atTime } from '../../lib/dates';
import { formatDate, todayISO } from '../../lib/schedule';
import { call } from '../../lib/supabase';
import { Title, Waiting, danger, input, plain, small } from './ui';

const Sheet = ({ day, title, register, reload }) => {
  const { saved, students } = register;
  const [ticks, setTicks] = useState({}); // changes since the last save, by student
  const [query, setQuery] = useState('');
  const { busy, message, run } = useAction();
  const here = (s) => ticks[s.id] ?? s.present === true;
  const changed = students.some((s) => here(s) !== (s.present === true));
  useUnsaved(changed);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = students.filter((s) => words.every((w) => `${s.name} ${s.email} ${s.branch} ${s.batch ?? ''}`.toLowerCase().includes(w)));
  const present = students.filter(here);
  const absent = students.filter((s) => !here(s) && !s.joinedAfter);
  const tick = (list, on) => setTicks((old) => ({ ...old, ...Object.fromEntries(list.map((s) => [s.id, on])) }));

  const save = () => {
    if (!present.length && !window.confirm('Nobody is ticked. Save everyone as absent?')) return;
    run(async () => {
      await call('admin_save_register', { p_day: day, p_title: title, p_present: present.map((s) => s.id), p_absent: absent.map((s) => s.id), p_base: saved?.at ?? null });
      await reload();
      setTicks({});
      return 'Attendance saved.';
    });
  };
  const clear = () => window.confirm('Remove all attendance saved for this class? It will no longer count for anyone.') && run(async () => {
    await call('admin_clear_register', { p_day: day, p_base: saved.at });
    await reload();
    setTicks({});
    return 'Attendance cleared.';
  });

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grow basis-60 text-sm font-semibold">Search<input type="search" placeholder="Name, email, branch or year" value={query} onChange={(e) => setQuery(e.target.value)} className={input} /></label>
        <button type="button" className={plain} disabled={busy || !shown.length} onClick={() => tick(shown, !shown.every(here))}>{shown.length && shown.every(here) ? 'Untick' : 'Tick'} {words.length ? `these ${shown.length}` : 'everyone'}</button>
        <button type="button" className={plain} disabled={busy} onClick={() => run(async () => { await reload(); return 'List refreshed. Your ticks are kept.'; })}><RefreshCw size={17} /> Refresh list</button>
      </div>
      <p className="mt-3 text-muted">Someone missing? Ask them to sign in on this site at /profile, then refresh the list.</p>
      <ul className="mt-4">
        {shown.map((s) => (
          <li key={s.id} className="border-b border-line">
            <label className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-xl px-3 py-2 ${here(s) ? 'bg-mint/30' : 'hover:bg-surface'}`}>
              <input type="checkbox" checked={here(s)} disabled={busy} onChange={(e) => tick([s], e.target.checked)} className="h-6 w-6 shrink-0 accent-cobalt" />
              <span className="min-w-0 grow">
                <span className="block break-words font-semibold">{s.name}</span>
                <span className="block text-sm text-muted [overflow-wrap:anywhere]">{[s.email, s.branch, s.batch].filter(Boolean).join(', ')}</span>
              </span>
              <span className={`shrink-0 text-right text-sm ${here(s) ? 'font-semibold' : 'text-muted'}`}>{here(s) ? 'Present' : s.joinedAfter ? 'Joined later' : saved || present.length ? 'Absent' : ''}</span>
            </label>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="py-8 text-muted">{words.length ? 'No students match that search.' : 'No students have signed in yet.'}</p>}
      <div className="sticky bottom-3 mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-ink p-4 text-white">
        <p className="grow"><strong>{present.length} present</strong>, {absent.length} absent{changed && saved && ' (not saved yet)'}<span role="status" className="block font-semibold empty:hidden">{message}</span></p>
        <button type="button" disabled={busy || !students.length || Boolean(saved && !changed)} onClick={save} className={`${small} bg-white text-ink enabled:hover:bg-sun`}>{busy ? 'Working' : 'Save attendance'}</button>
      </div>
      {saved && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted">Last saved by {saved.by}, {atTime(saved.at)}</p>
          <button type="button" className={danger} disabled={busy} onClick={clear}>Clear attendance</button>
        </div>
      )}
    </>
  );
};

/** Marks who came to one class. */
const Register = () => {
  const { day } = useParams();
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day));
  const back = <Link to="/admin/attendance" className="link"><ArrowLeft size={18} /> All classes</Link>;
  return <>{back}{valid ? <Loader key={day} day={day} /> : <p className="mt-4 text-lg">There is no class on this date.</p>}</>;
};

const Loader = ({ day }) => {
  const { data, error, reload } = useLoad('admin_register', { p_day: day });
  const site = useLoad('site_content');
  if (!data || !site.data) return <Waiting error={error ?? site.error} retry={() => { reload(); site.reload(); }} />;
  const title = classesFrom(site.data).find((c) => c.date === day)?.title ?? data.saved?.title;
  if (!title) return <p className="mt-4 text-lg">There is no class on {formatDate(day)}. Add it to the calendar first.</p>;
  return (
    <div className="mt-2">
      <Title about={`${formatDate(day)}. Tick everyone who came. Anyone left unticked is absent.`}>{title}</Title>
      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral px-5 py-3 font-semibold">{error}</p>}
      {day > todayISO()
        ? <p className="text-lg">You can mark attendance from the day of the class.</p>
        : <Sheet day={day} title={title} register={data} reload={reload} />}
    </div>
  );
};

export default Register;
