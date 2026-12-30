import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import Connectome from '../components/Connectome';
import NetworkLab from '../components/NetworkLab';
import ProfilePhoto from '../components/ProfilePhoto';
import LeaderboardTable from '../components/LeaderboardTable';
import ProgrammeList from '../components/ProgrammeList';
import SmartLink from '../components/SmartLink';
import SpikeTrain from '../components/SpikeTrain';
import { nextSession, formatDate, todayISO, sessions, planningNote } from '../lib/schedule';
import { isClosed, isOver, statusOf, useEvents, whenOf } from '../lib/events';
import { useAccess } from '../lib/access';
import { usePublicList } from '../lib/publicData';
import { sized } from '../lib/images';
import { hasLink, NOTES_URL, participantsOf } from '../lib/links';
import { content } from '../lib/content';

const { announcements, leaderboard, events, team, site } = content;

const PRIORITY = { high: 'bg-coral', medium: 'bg-sun', low: 'bg-sky' };
const crew = team.core.filter((m) => m.name !== '--');
const featuredSlug = events[site.featuredEvent]?.images.length ? site.featuredEvent : Object.keys(events).find((slug) => events[slug].images.length);
const featured = events[featuredSlug];
// The built-in event has a photo of the full hall, which suits the large tile better than its first photo.
const hero = featured && (featuredSlug === '24-AI' && featured.images[5] ? featured.images[5] : featured.images[0]);
const others = leaderboard.contests.filter((c) => c.slug !== featuredSlug).reverse();
const winnerLine = (winner) => (winner?.toUpperCase() === 'UPCOMING' ? 'Coming up' : `Won by ${winner}`);

const Hero = () => {
  const { signedIn } = useAccess();
  return (
    <section className="wrap grid items-center gap-x-6 gap-y-8 pb-10 pt-8 lg:min-h-[min(calc(100dvh-5rem),56rem)] lg:grid-cols-[1fr_1.12fr] lg:py-4">
      <div className="animate-rise">
        <h1 className="font-display text-[clamp(3.75rem,9.2vw,8.75rem)] font-extrabold leading-[0.88] tracking-[-0.04em]">
          {site.headline}
        </h1>
        <p className="mt-8 max-w-md text-xl leading-snug text-muted">
          We are <strong className="font-bold text-ink">SYNAPSE</strong>. {site.intro}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/resources" className="btn btn-main">Start learning <ChevronRight size={18} /></Link>
          {signedIn ? <Link to="/profile" className="btn btn-line">My profile</Link> : <Link to="/join" className="btn btn-line">Join SYNAPSE</Link>}
        </div>
        <p className="mt-8 text-muted">Est. 2022 at IIIT Senapati, Manipur</p>
      </div>
      <Connectome className="mx-auto w-full max-w-[min(48rem,calc(100dvh-6rem))] max-lg:max-w-[40rem]" />
    </section>
  );
};

/** Shown only while an event is open for registration. */
const OpenEvents = () => {
  const { events } = useEvents();
  const open = events?.filter((e) => e.state === 'open' && !isOver(e) && !isClosed(e)).slice(0, 3) ?? [];
  if (!open.length) return null;
  return (
    <section className="tile bg-mint lg:col-span-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="h2">Register for an event</h2>
        <Link to="/events" className="btn btn-dark">See all events</Link>
      </div>
      <ul className="mt-8">
        {open.map((e) => (
          <li key={e.id} className="border-t-2 border-ink">
            <Link to={`/events/${e.id}`} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4 hover:underline">
              <span className="min-w-0 [overflow-wrap:anywhere]"><span className="h3 block">{e.title}</span><span className="block">{whenOf(e)}</span></span>
              <span className="font-semibold">{e.mine ? 'You are registered' : statusOf(e)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Programmes = () => (
  <section className="tile bg-pink pb-2 lg:col-span-12">
    <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
      <h2 className="h2">What makes us SYNAPSE</h2>
      <Link to="/programmes" className="btn btn-dark">Explore programmes</Link>
    </div>
    <ProgrammeList />
  </section>
);

const Broadcasts = () => (
  <section className="tile flex flex-col bg-surface lg:col-span-5">
    <h2 className="h2">System broadcasts</h2>
    <ul className="mt-auto pt-8">
      {!announcements.length && <li className="border-t border-line pt-5 text-muted">Nothing new right now.</li>}
      {announcements.map((item) => {
        const past = item.on && item.on < todayISO();
        return (
          <li key={item.id} className="border-t border-line py-5 last:pb-0">
            <p className="flex items-center gap-2.5 text-muted">
              <span className={`h-3 w-3 shrink-0 rounded-full ${past ? 'bg-edge' : PRIORITY[item.priority] ?? 'bg-edge'}`} />
              {item.date}{past && ', completed'}
            </p>
            <h3 className="h3 mt-2 text-3xl">{item.title}</h3>
            {hasLink(item.link) && (
              <SmartLink to={item.link} className="link mt-2">Read details <ArrowRight size={18} /></SmartLink>
            )}
          </li>
        );
      })}
    </ul>
  </section>
);

const Season = () => {
  const next = nextSession();
  const [selected, setSelected] = useState((next ?? sessions.at(-1)).id);
  const session = sessions.find((s) => s.id === selected);
  return (
    <section className="tile bg-coral lg:col-span-7">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <h2 className="h2 max-w-md">
          {next ? 'Every spike is a session' : `${sessions.length} sessions, from first principles to Python core`}
        </h2>
        <Link to="/calendar" className="btn btn-dark">Open the calendar</Link>
      </div>
      <div className="mt-8"><SpikeTrain selected={selected} onSelect={setSelected} accent="fill-white" /></div>
      <Link to={`/calendar?session=${session.id}`} className="mt-5 block w-fit" aria-live="polite">
        <span className="block">{formatDate(session.date)}, {session.time}</span>
        <span className="h3 mt-1 block text-2xl underline decoration-2 underline-offset-4">{session.title}</span>
      </Link>
      {!next && <p className="mt-5 max-w-lg">{planningNote()}</p>}
    </section>
  );
};

const TopThree = () => (
  <section className="tile bg-sun lg:col-span-5">
    <h2 className="h2">Monthly top 3</h2>
    <div className="mt-8">
      <LeaderboardTable data={leaderboard.monthly.slice(0, 3)} caption="Top three members this month" />
      <Link to="/leaderboard" className="link mt-4">View full leaderboard <ArrowRight size={18} /></Link>
    </div>
  </section>
);

const FeaturedEvent = () => (
  <Link to={`/leaderboard/${featuredSlug}`} className="group relative block min-h-[24rem] overflow-hidden rounded-[2rem] lg:col-span-7">
    <img
      src={sized(hero, 1400)}
      alt={`${featured.name}, photo`}
      loading="lazy"
      className="absolute inset-0 h-full w-full object-cover"
    />
    <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-4 rounded-3xl bg-mint p-6 transition-colors group-hover:bg-paper">
      <span>
        <span className="block">{featured.date}, {participantsOf(featured)}</span>
        <span className="h2 mt-1 block">{featured.name}</span>
        {featured.winners.length > 0 && <span className="mt-1.5 block font-semibold">Won by {featured.winners[0].name}</span>}
      </span>
      <ArrowUpRight size={34} className="shrink-0" aria-hidden="true" />
    </span>
  </Link>
);

const OtherEvents = () => (
  <section className="tile bg-mint lg:col-span-7">
    <h2 className="h2">Where members compete</h2>
    <ul className="mt-8 grid gap-x-8 sm:grid-cols-2">
      {others.map((c) => (
        <li key={c.slug || c.name} className="border-t-2 border-ink">
          <Link to={events[c.slug] ? `/leaderboard/${c.slug}` : '/leaderboard?tab=past-winners'} className="block py-5 hover:underline">
            <span className="block">{c.date}</span>
            <span className="h3 mt-1 block">{c.name}</span>
            <span className="mt-1 block">{winnerLine(c.winner)}</span>
          </Link>
        </li>
      ))}
    </ul>
    <Link to="/leaderboard?tab=past-winners" className="link">All past winners <ArrowRight size={18} /></Link>
  </section>
);

/** Shown once the showcase has a project. */
const Showcase = () => {
  const { list } = usePublicList('showcase_list');
  if (!list?.length) return null;
  return (
    <section className="tile bg-surface lg:col-span-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="h2">Built by our students</h2>
        <Link to="/showcase" className="btn btn-main">Open the showcase</Link>
      </div>
      <ul className="mt-8 grid gap-x-8 md:grid-cols-3">
        {list.slice(0, 3).map((p) => (
          <li key={p.id} className="min-w-0 border-t-2 border-ink">
            <Link to="/showcase" className="block py-5 [overflow-wrap:anywhere] hover:underline">
              <span className="h3 block">{p.title}</span>
              <span className="mt-1 block">By {p.makers}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Library = () => (
  <section className="tile flex min-h-64 flex-col justify-between gap-8 bg-sky lg:col-span-5">
    <div>
      <h2 className="h2">Knowledge base</h2>
      <p className="mt-3 text-lg">Skills employers ask for, projects that prove them, and papers worth reading.</p>
    </div>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <Link to="/resources" className="btn btn-dark">Browse resources</Link>
      <Link to="/mldlc" className="link">ML life cycle <ArrowRight size={18} /></Link>
      <SmartLink to={NOTES_URL} className="link">Session notes <ArrowUpRight size={18} /></SmartLink>
    </div>
  </section>
);

const Crew = () => (
  <section className="px-2 sm:px-3">
    <div className="tile mx-auto max-w-[86rem] bg-cobalt text-white">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="h2 max-w-xl">The people behind the network</h2>
        <Link to="/team" className="btn bg-white text-ink hover:bg-sun">Meet the team</Link>
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-5">
        {crew.map((m) => (
          <li key={m.name}>
            <Link to="/team" className="group block [--color-cobalt:var(--color-sun)]">
              <ProfilePhoto member={m} />
              <span className="h3 mt-3 block">{m.name}</span>
              <span className="mt-0.5 block text-white/85">{m.role}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const Home = () => (
  <>
    <Hero />
    <div className="px-2 sm:px-3">
      <div className="mx-auto grid max-w-[86rem] gap-3 lg:grid-cols-12 [&>*]:min-w-0">
        <OpenEvents />
        <Programmes />
        <Broadcasts />
        <Season />
        <TopThree />
        {featured && <FeaturedEvent />}
        <OtherEvents />
        <Library />
        <Showcase />
      </div>
    </div>
    <NetworkLab />
    <Crew />
  </>
);

export default Home;
