import { Link } from 'react-router-dom';
import { isOver, statusOf, useEvents, whenOf } from '../../lib/events';

/** Events the student registered for: coming ones first, then the latest. */
const MyEvents = () => {
  const { events } = useEvents();
  if (!events) return null;
  const mine = events.filter((e) => e.mine);
  const rows = [...mine.filter((e) => !isOver(e)), ...mine.filter(isOver).reverse()];
  return (
    <section className="tile bg-sky">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h2 className="h2">My events</h2>
        <Link to="/events" className="btn btn-dark">See all events</Link>
      </div>
      {!rows.length && <p className="mt-4 text-lg">Events you register for appear here.</p>}
      <ul className="mt-6 empty:hidden">
        {rows.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-ink/20 py-2">
            <Link to={`/events/${e.id}`} className="min-w-0 grow basis-60 py-1 underline-offset-4 hover:underline">
              <span className="block font-semibold [overflow-wrap:anywhere]">{e.title}</span>
              <span className="block text-sm [overflow-wrap:anywhere]">{whenOf(e)}{e.mine.team && `, team ${e.mine.team}`}</span>
            </Link>
            <span className="font-semibold">{e.state === 'cancelled' || isOver(e) ? statusOf(e) : 'Registered'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default MyEvents;
