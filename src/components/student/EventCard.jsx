import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, MapPin } from 'lucide-react';
import { useAccess } from '../../lib/access';
import { closesOf, findsTeams, hasStarted, isClosed, isFull, statusOf, whenOf } from '../../lib/events';
import { call } from '../../lib/supabase';

const field = 'mt-1 block min-h-13 w-full rounded-2xl border-2 border-edge bg-white px-4 font-normal';

/** Registering, changing the team name and giving the seat back. */
const Registration = ({ event, onChange }) => {
  const [team, setTeam] = useState(event.mine?.team ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const { signedIn } = useAccess();
  const { mine } = event;
  const open = event.state === 'open' && !isClosed(event);

  const act = async (name, args, done) => {
    setBusy(true);
    setMessage(null);
    try {
      await call(name, args);
      setMessage(done);
    } catch (e) {
      setMessage(e.message);
    }
    await onChange(); // also after a refusal, so the seats and status shown are current
    setBusy(false);
  };
  const register = (e) => {
    e.preventDefault();
    act('event_register', { p_event: event.id, p_team: event.asksTeam ? team : null }, mine ? 'Team name saved.' : null);
  };
  const leave = () => window.confirm(`Cancel your registration for ${event.title}? Someone else can then take your place.`)
    && act('event_leave', { p_event: event.id }, 'Your registration was cancelled.');

  const canRegister = open && (mine ? event.asksTeam : !isFull(event));
  if (!mine && !canRegister && !message) return null;
  return (
    <div className="mt-6">
      {mine && (
        <p className="flex w-fit items-center gap-2 rounded-xl bg-mint px-3 py-1 font-semibold">
          <Check size={18} className="shrink-0" aria-hidden="true" /> <span className="[overflow-wrap:anywhere]">You are registered{mine.team && `, team ${mine.team}`}</span>
        </p>
      )}
      {canRegister && !signedIn && <Link to="/profile" className="btn btn-dark">Sign in to register</Link>}
      {canRegister && signedIn && (
        <form onSubmit={register} className="mt-4 flex max-w-xl flex-wrap items-end gap-3">
          {event.asksTeam && (
            <label className="grow basis-60 font-semibold">Team name
              <input required maxLength={60} value={team} onChange={(e) => setTeam(e.target.value)} className={field} />
            </label>
          )}
          <button className="btn btn-main" disabled={busy || Boolean(mine && team.trim() === mine.team)}>{mine ? 'Save team name' : 'Register'}</button>
          {event.asksTeam && !mine && <p className="basis-full text-muted">Every member registers separately. Use exactly the same team name.</p>}
        </form>
      )}
      {mine && event.state === 'open' && !hasStarted(event) && <button type="button" className="link mt-2" disabled={busy} onClick={leave}>Cancel my registration</button>}
      <p role="status" className="mt-3 font-semibold empty:hidden">{message}</p>
    </div>
  );
};

const EventCard = ({ event, onChange, alone = false }) => {
  const Heading = alone ? 'h1' : 'h2';
  return (
    <article className="tile bg-surface">
      <p className={`w-fit rounded-xl px-3 py-1 font-semibold ${event.state === 'cancelled' ? 'bg-coral' : 'bg-white'}`}>{statusOf(event)}</p>
      <Heading className="h2 mt-4 [overflow-wrap:anywhere]">
        {alone ? event.title : <Link to={`/events/${event.id}`} className="underline-offset-4 hover:underline">{event.title}</Link>}
      </Heading>
      <ul className="mt-4 space-y-1.5 text-lg">
        <li className="flex gap-2.5"><Clock size={20} className="mt-1 shrink-0" aria-hidden="true" /> {whenOf(event)} IST</li>
        <li className="flex gap-2.5"><MapPin size={20} className="mt-1 shrink-0" aria-hidden="true" /> <span className="[overflow-wrap:anywhere]">{event.place}</span></li>
      </ul>
      {event.about && <p className="mt-4 max-w-3xl whitespace-pre-line [overflow-wrap:anywhere]">{event.about}</p>}
      {event.state === 'open' && !isClosed(event) && <p className="mt-4 text-muted">Register by {closesOf(event)} IST.</p>}
      <Registration event={event} onChange={onChange} />
      {!alone && findsTeams(event) && <Link to={`/events/${event.id}#team`} className="link mt-2">Find teammates</Link>}
    </article>
  );
};

export default EventCard;
