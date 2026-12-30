import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Download, MessageSquare, Pencil, Plus, RefreshCw } from 'lucide-react';
import { can } from '../../lib/access';
import { saveCsv, useAction, useLoad } from '../../lib/admin';
import { atTime } from '../../lib/dates';
import { closesOf, isOver, statusOf, whenOf } from '../../lib/events';
import { call } from '../../lib/supabase';
import { Dialog, Tag, Title, Waiting, danger, dark, input, plain } from './ui';

const STATES = { draft: 'Draft, only the team can see it', open: 'Published, students can register', cancelled: 'Cancelled, shown to students as cancelled' };
const countOf = (e) => `${e.taken}${e.seats === null ? '' : ` of ${e.seats}`} registered`;
const stateOf = (e) => (e.state === 'draft' ? 'Draft' : statusOf(e));

// Date fields hold IST wall-clock times, wherever the editor's computer is.
const IST = 5.5 * 3600000;
const toField = (value) => (value ? new Date(Date.parse(value) + IST).toISOString().slice(0, 16) : '');
const fromField = (value) => (value ? `${value}:00+05:30` : null);

/** Adds an event, or changes one when `event` is given. */
const EventForm = ({ event, onDone, onClose }) => {
  const [form, setForm] = useState({
    title: event?.title ?? '', about: event?.about ?? '', place: event?.place ?? '', seats: event?.seats ?? '',
    startsAt: toField(event?.startsAt), endsAt: toField(event?.endsAt), closesAt: toField(event?.closesAt),
    asksTeam: event?.asksTeam ?? false, state: event?.state ?? 'draft',
  });
  const { busy, message, run } = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    let id;
    const ok = await run(async () => {
      id = await call('admin_save_event', {
        p_id: event?.id ?? null,
        p_event: {
          ...form, seats: form.seats === '' ? null : Number(form.seats),
          startsAt: fromField(form.startsAt), endsAt: fromField(form.endsAt), closesAt: fromField(form.closesAt),
        },
        p_base: event?.updatedAt ?? null,
      });
    });
    if (ok) onDone(id);
  };
  return (
    <Dialog title={event ? 'Edit event' : 'Add an event'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="font-semibold sm:col-span-2">Title<input required maxLength={120} value={form.title} onChange={set('title')} className={input} /></label>
        <label className="font-semibold sm:col-span-2">Details <span className="font-normal text-muted">optional</span><textarea rows={5} maxLength={2000} value={form.about} onChange={set('about')} className={input} /></label>
        <label className="font-semibold sm:col-span-2">Place<input required maxLength={120} placeholder="Room, or Online" value={form.place} onChange={set('place')} className={input} /></label>
        <label className="font-semibold">Starts, IST<input required type="datetime-local" value={form.startsAt} onChange={set('startsAt')} className={input} /></label>
        <label className="font-semibold">Ends, IST<input required type="datetime-local" min={form.startsAt} value={form.endsAt} onChange={set('endsAt')} className={input} /></label>
        <label className="font-semibold">Registration closes, IST<input required type="datetime-local" max={form.startsAt} value={form.closesAt} onChange={set('closesAt')} className={input} /></label>
        <label className="font-semibold">Seats <span className="font-normal text-muted">empty for no limit</span><input type="number" min={1} max={5000} value={form.seats} onChange={set('seats')} className={input} /></label>
        <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" checked={form.asksTeam} onChange={set('asksTeam')} className="h-5 w-5 accent-cobalt" /> Ask for a team name, such as for a hackathon</label>
        <label className="font-semibold sm:col-span-2">Status
          <select value={form.state} onChange={set('state')} className={input}>
            {Object.entries(STATES).map(([id, name]) => <option key={id} value={id} disabled={id === 'draft' && event?.taken > 0}>{name}</option>)}
          </select>
        </label>
        {event?.taken > 0 && <p className="text-muted sm:col-span-2">Registered students see changes on the site, but are not notified. Message them if the time or place changes.</p>}
        {message && <p role="alert" className="font-semibold sm:col-span-2">{message}</p>}
        <div className="sm:col-span-2"><button className={dark} disabled={busy}>{busy ? 'Saving' : 'Save event'}</button></div>
      </form>
    </Dialog>
  );
};

/** Every event, newest first. */
const Events = () => {
  const { data, error, reload } = useLoad('admin_events');
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();
  return (
    <>
      <Title about="Workshops, hackathons and talks that students register for. Regular classes belong in the calendar." actions={<button type="button" className={dark} onClick={() => setAdding(true)}><Plus size={17} /> Add event</button>}>Events</Title>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <ul>
          {!data.length && <li className="text-muted">No events yet. Add one, then publish it when it is ready.</li>}
          {data.map((e) => (
            <li key={e.id} className="border-b border-line">
              <Link to={`/admin/events/${e.id}`} className="flex min-h-14 flex-wrap items-center gap-x-6 gap-y-1 py-3 hover:bg-surface">
                <span className="min-w-0 grow basis-60"><span className="block font-semibold [overflow-wrap:anywhere]">{e.title}</span><span className="block text-sm text-muted">{whenOf(e)}</span></span>
                <span className="text-muted">{countOf(e)}</span>
                <Tag className={e.state === 'cancelled' ? 'bg-coral' : e.state === 'draft' ? 'bg-sun' : isOver(e) ? 'bg-line' : 'bg-mint'}>{stateOf(e)}</Tag>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {adding && <EventForm onClose={() => setAdding(false)} onDone={(id) => navigate(`/admin/events/${id}`)} />}
    </>
  );
};

const CopyLink = ({ id }) => {
  const [note, setNote] = useState('Copy link');
  const copy = () => navigator.clipboard.writeText(`${window.location.origin}/events/${id}`).then(() => setNote('Copied'), () => setNote('Could not copy'));
  return <button type="button" className={plain} onClick={copy}>{note === 'Copied' ? <Check size={17} /> : <Copy size={17} />} <span aria-live="polite">{note}</span></button>;
};

const People = ({ event, team, busy, onRemove }) => {
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  // Team members sit together, so a hackathon list reads team by team.
  const sorted = event.asksTeam
    ? event.people.toSorted((a, b) => (a.team ?? '').localeCompare(b.team ?? '', undefined, { sensitivity: 'base' }))
    : event.people;
  const rows = sorted.filter((p) => words.every((w) => `${p.name} ${p.email} ${p.branch} ${p.batch ?? ''} ${p.team ?? ''}`.toLowerCase().includes(w)));
  if (!event.people.length) return <p className="mt-2 text-muted">Nobody has registered yet.</p>;
  return (
    <>
      <label className="mt-3 block text-sm font-semibold">Search<input type="search" placeholder="Name, email, branch or team" value={query} onChange={(e) => setQuery(e.target.value)} className={input} /></label>
      <ul className="mt-3">
        {rows.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-3">
            <span className="min-w-0 grow basis-60">
              {can(team, 'students.view') ? <Link to={`/admin/students/${p.id}`} className="block font-semibold underline-offset-4 [overflow-wrap:anywhere] hover:underline">{p.name}</Link> : <span className="block font-semibold [overflow-wrap:anywhere]">{p.name}</span>}
              <span className="block text-sm text-muted [overflow-wrap:anywhere]">{[p.email, p.branch, p.batch].filter(Boolean).join(', ')}</span>
              <span className="block text-sm text-muted">Registered {atTime(p.at)}</span>
            </span>
            {p.team && <Tag className="max-w-full truncate bg-sky">{p.team}</Tag>}
            <button type="button" className={plain} disabled={busy} aria-label={`Remove ${p.name} from this event`} onClick={() => onRemove(p)}>Remove</button>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="py-6 text-muted">Nobody matches that search.</p>}
    </>
  );
};

/** One event and everyone registered for it. */
export const EventDetail = ({ team }) => {
  const { id } = useParams();
  const { data: event, error, reload } = useLoad('admin_event', { p_id: id });
  const [editing, setEditing] = useState(false);
  const { busy, message, run } = useAction();
  const navigate = useNavigate();
  const back = <Link to="/admin/events" className="link"><ArrowLeft size={18} /> All events</Link>;
  if (!event) return <>{back}<Waiting error={error} retry={reload} /></>;

  const remove = (p) => window.confirm(`Remove ${p.name} from ${event.title}? They are not told, and can register again while registration is open.`)
    && run(async () => {
      await call('admin_remove_registration', { p_event: id, p_user: p.id });
      await reload();
      return `${p.name} was removed.`;
    });
  const drop = async () => {
    const people = event.people.length ? ` and its list of ${event.people.length} registered ${event.people.length === 1 ? 'student' : 'students'}` : '';
    if (window.confirm(`Delete ${event.title}${people}? This cannot be undone.`) && await run(() => call('admin_delete_event', { p_id: id }))) navigate('/admin/events');
  };
  const save = () => saveCsv(`${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event'}-registrations.csv`, [
    ['Name', 'Email', 'Branch', 'Graduation year', ...(event.asksTeam ? ['Team'] : []), 'Registered'],
    ...event.people.map((p) => [p.name, p.email, p.branch, p.batch, ...(event.asksTeam ? [p.team] : []), atTime(p.at)]),
  ]);
  return (
    <>
      {back}
      <div className="mt-2">
        <Title about={`${whenOf(event)} IST. ${event.place}`} actions={<button type="button" className={dark} onClick={() => setEditing(true)}><Pencil size={17} /> Edit event</button>}><span className="[overflow-wrap:anywhere]">{event.title}</span></Title>
      </div>
      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral px-5 py-3 font-semibold">{error}</p>}
      <p><strong>{stateOf(event)}.</strong> Registration {new Date(event.closesAt) > new Date() ? 'closes' : 'closed'} {closesOf(event)}.</p>
      {event.about && <p className="mt-3 max-w-3xl whitespace-pre-line text-muted [overflow-wrap:anywhere]">{event.about}</p>}
      <p role="status" className="mt-4 font-semibold empty:hidden">{message}</p>

      <h2 className="h3 mt-10 text-2xl">{countOf(event)}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={plain} disabled={busy} onClick={() => run(async () => { await reload(); return 'List refreshed.'; })}><RefreshCw size={17} /> Refresh list</button>
        <button type="button" className={plain} disabled={!event.people.length} onClick={save}><Download size={17} /> Export</button>
        {event.people.length > 0 && can(team, 'messages') && can(team, 'students.view') && (
          <Link to="/admin/messages" state={{ to: event.people.map((p) => p.id) }} className={`${plain} hover:bg-line`}><MessageSquare size={17} /> Message everyone</Link>
        )}
        {event.state !== 'draft' && <CopyLink id={id} />}
      </div>
      <People event={event} team={team} busy={busy} onRemove={remove} />
      <div className="mt-12 border-t border-line pt-6"><button type="button" className={danger} disabled={busy} onClick={drop}>Delete event</button></div>
      {editing && <EventForm event={event} onClose={() => setEditing(false)} onDone={() => { setEditing(false); run(async () => { await reload(); return 'Event saved.'; }); }} />}
    </>
  );
};

export default Events;
