import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import Lightbox from '../components/Lightbox';
import PageHeader from '../components/PageHeader';
import NotFound from './NotFound';
import { sized } from '../lib/images';
import { participantsOf } from '../lib/links';
import { content } from '../lib/content';

const { events } = content;

const PLACES = { 1: 'Champion', 2: '2nd place', 3: '3rd place' };
const HEIGHTS = { 1: 'md:pt-10 md:pb-24', 2: 'md:pt-8 md:pb-14', 3: 'md:pt-8 md:pb-8' };
const ORDER = { 1: 'md:order-2', 2: 'md:order-1', 3: 'md:order-3' };
/** Gallery tile shape: two large photos, and a wide closing pair when the last row would be half empty. */
const isLarge = (i) => i === 0 || i === 5;
const isWide = (i, n) => {
  const cells = n + 3 * [0, 5].filter((b) => b < n).length;
  return cells % 4 === 2 && i >= n - 2 && !isLarge(i);
};
const prizeText = (prize) => (prize?.toUpperCase() === 'PENDING' ? 'Prize pending' : prize);

const HackathonDetails = () => {
  const { slug } = useParams();
  const [open, setOpen] = useState(null);
  const event = Object.hasOwn(events, slug) ? events[slug] : null;
  if (!event) return <NotFound title="We don’t have a page for that event" to="/leaderboard?tab=past-winners" action="See past events" />;

  const photos = event.images.map((src, i) => ({
    src: sized(src, 1600),
    alt: `${event.name}, photo ${i + 1}`,
    title: event.name,
    detail: `Photo ${i + 1} of ${event.images.length}`,
  }));

  return (
    <>
      <PageHeader title={event.name} region="events">
        <p>{event.date}, {event.location.toLowerCase() === 'offline' ? 'on campus' : event.location}, {participantsOf(event)}</p>
        <Link to="/leaderboard?tab=past-winners" className="link mt-4">
          <ArrowLeft size={18} /> Back to past events
        </Link>
      </PageHeader>

      <section className="wrap py-16 md:py-24">
        <h2 className="h2">Hall of fame</h2>
        {!event.winners.length && <p className="mt-4 text-lg text-muted">Winners will be listed here after the event.</p>}
        <ol className={`mt-10 grid gap-4 md:items-end ${event.winners.length > 1 ? 'md:grid-cols-3' : 'max-w-xl'}`}>
          {event.winners.map((w) => (
            <li
              key={w.rank}
              className={`rounded-3xl p-7 md:rounded-b-none ${ORDER[w.rank] ?? ''} ${HEIGHTS[w.rank] ?? ''} ${
                w.rank === 1 ? 'bg-mint' : 'bg-surface'
              }`}
            >
              {w.rank === 1 && <Trophy size={40} className="mb-6" aria-hidden="true" />}
              <p className={w.rank === 1 ? '' : 'text-muted'}>{PLACES[w.rank] ?? `${w.rank}th place`}</p>
              <p className="h3 mt-1 text-2xl [overflow-wrap:anywhere] lg:text-3xl">{w.name}</p>
              <p className="mt-3 font-medium">{prizeText(w.prize)}</p>
            </li>
          ))}
        </ol>

        <div className="mt-20 grid gap-14 md:grid-cols-2">
          <div>
            <h2 className="h2">The jury</h2>
            <ul className="mt-6">
              {event.judges.map((j) => <li key={j} className="border-t border-line py-4 text-lg">{j}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="h2">Bounties</h2>
            <ul className="mt-6">
              {event.prizes.map((p) => <li key={p} className="border-t border-line py-4 text-lg">{p}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {photos.length > 0 && (
        <section className="pb-16 md:pb-24">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="h2">Gallery</h2>
              <Link to="/gallery" className="link">All event photos</Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
              {event.images.map((src, i) => (
                <li key={src} className={isLarge(i) ? 'col-span-2 row-span-2' : isWide(i, event.images.length) ? 'md:col-span-2' : ''}>
                  <button type="button" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1}`} className="group block h-full w-full overflow-hidden rounded-2xl bg-surface">
                    <img
                      src={sized(src, isLarge(i) || isWide(i, event.images.length) ? 1000 : 600)}
                      alt=""
                      loading="lazy"
                      className={`${isWide(i, event.images.length) ? 'aspect-4/3 md:aspect-video' : 'aspect-4/3'} h-full w-full transition-transform duration-500 group-hover:scale-105 ${i === 0 ? 'object-contain' : 'object-cover'}`}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {open !== null && <Lightbox items={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
};

export default HackathonDetails;
