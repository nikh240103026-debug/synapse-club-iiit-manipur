import { useCallback, useEffect, useState } from 'react';
import { hasSession } from './access';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** Events that are not over, plus every event the signed-in student registered for. */
const loadEvents = async () => {
  if (!url || !key) return [];
  if (hasSession()) return (await import('./supabase')).call('event_list');
  // Visitors do not need the sign-in code, so ask the database directly.
  const res = await fetch(`${url}/rest/v1/rpc/event_list`, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: '{}',
  });
  if (!res.ok) throw new Error('Events could not be loaded.');
  return res.json();
};

/** `events` is null until they load. */
export const useEvents = () => {
  const [state, setState] = useState({ events: null, failed: false });
  const reload = useCallback(
    () => loadEvents().then(
      (events) => setState({ events, failed: false }),
      () => setState((s) => ({ ...s, failed: true })),
    ),
    [],
  );
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
};

export const isOver = (e) => new Date(e.endsAt) <= new Date();
export const hasStarted = (e) => new Date(e.startsAt) <= new Date();
export const isClosed = (e) => new Date(e.closesAt) <= new Date();
export const isFull = (e) => e.seats !== null && e.taken >= e.seats;

const format = (options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...options });
const day = format({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const clock = format({ hour: 'numeric', minute: '2-digit', hour12: true });
const moment = (value) => `${day.format(new Date(value))}, ${clock.format(new Date(value))}`;

/** "Sat, 9 Jan 2027, 10:00 am to 5:00 pm", with the second date only when it differs. */
export const whenOf = (e) => {
  const sameDay = day.format(new Date(e.startsAt)) === day.format(new Date(e.endsAt));
  return `${moment(e.startsAt)} to ${sameDay ? clock.format(new Date(e.endsAt)) : moment(e.endsAt)}`;
};
export const closesOf = (e) => moment(e.closesAt);

/** One line on whether someone can still register. */
export const statusOf = (e) => {
  if (e.state === 'cancelled') return 'Cancelled';
  if (isOver(e)) return 'Finished';
  if (isClosed(e)) return 'Registration closed';
  if (isFull(e)) return 'Full';
  if (e.seats === null) return 'Registration open';
  const left = e.seats - e.taken;
  return `${left} ${left === 1 ? 'seat' : 'seats'} left`;
};
