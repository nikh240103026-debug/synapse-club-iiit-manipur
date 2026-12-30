import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EventCard from '../components/student/EventCard';
import TeamFinder from '../components/student/TeamFinder';
import { findsTeams, isOver, useEvents } from '../lib/events';

const One = ({ id, events, reload }) => {
  const event = events.find((e) => e.id === id);
  return (
    <div className="mx-auto min-h-[60vh] max-w-[86rem] px-2 pt-2 sm:px-3">
      <Link to="/events" className="link mb-3 ml-3"><ArrowLeft size={18} /> All events</Link>
      {event ? <><EventCard event={event} onChange={reload} alone />{findsTeams(event) && <TeamFinder event={event} />}</> : (
        <div className="tile bg-surface">
          <h1 className="h2">This event is over or does not exist</h1>
          <p className="mt-3 text-lg">See what is coming up under All events.</p>
        </div>
      )}
    </div>
  );
};

/** Events students can register for. With an id in the address, only that one, so it can be shared. */
const Events = () => {
  const { id } = useParams();
  const { events, failed, reload } = useEvents();
  const waiting = failed
    ? <div role="alert"><p className="text-lg font-semibold">Events could not be loaded.</p><button type="button" className="link" onClick={reload}>Try again</button></div>
    : <p role="status" className="text-lg">Loading events</p>;
  if (id) return events ? <One key={id} id={id} events={events} reload={reload} /> : <div className="wrap min-h-[60vh] pt-16">{waiting}</div>;

  const coming = events?.filter((e) => !isOver(e));
  return (
    <>
      <PageHeader title="Events" region="events">
        <p>Workshops, hackathons and talks. Register here with your college account.</p>
      </PageHeader>
      <div className="mx-auto max-w-[86rem] space-y-3 px-2 pt-3 sm:px-3">
        {!events && <div className="tile">{waiting}</div>}
        {coming?.map((e) => <EventCard key={e.id} event={e} onChange={reload} />)}
        {coming?.length === 0 && (
          <div className="tile bg-surface">
            <h2 className="h2">No events are open right now</h2>
            <p className="mt-3 text-lg">New ones appear here. Club classes are on the <Link to="/calendar" className="link">calendar</Link></p>
          </div>
        )}
        <p className="flex flex-wrap gap-x-8 px-4 py-4"><Link to="/leaderboard?tab=past-winners" className="link">Past events and winners</Link><Link to="/gallery" className="link">Event photos</Link></p>
      </div>
    </>
  );
};

export default Events;
