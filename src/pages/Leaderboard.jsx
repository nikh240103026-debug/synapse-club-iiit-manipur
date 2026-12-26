import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Trophy } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import LeaderboardTable from '../components/LeaderboardTable';
import leaderboard from '../data/leaderboard.json';
import events from '../data/hackathondata.json';
import { sized } from '../lib/images';

const PERIODS = { weekly: 'Weekly', monthly: 'Monthly' };

const Rankings = () => {
  const [period, setPeriod] = useState('weekly');
  return (
    <section className="grid gap-12 lg:grid-cols-[1fr_2fr] lg:gap-20">
      <div>
        <h2 className="h2">Current rankings</h2>
        <p className="mt-4 max-w-sm text-muted">Updated rankings for SYNAPSE participants. Bars compare each score with the leader’s.</p>
        <div className="seg mt-6" role="group" aria-label="Period">
          {Object.entries(PERIODS).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={period === id} onClick={() => setPeriod(id)}>{label}</button>
          ))}
        </div>
      </div>
      <div className="tile bg-sun">
        <LeaderboardTable key={period} data={leaderboard[period] ?? []} caption={`${PERIODS[period]} rankings`} />
      </div>
    </section>
  );
};

const PastWinners = () => (
  <section>
    <h2 className="h2">Past event winners and champions</h2>
    <p className="mt-4 max-w-xl text-muted">Historical records of hackathon champions and past competition winners at SYNAPSE IIITM.</p>
    <ul className="mt-10">
      {leaderboard.contests.map((c) => {
        const upcoming = c.winner?.toUpperCase() === 'UPCOMING';
        const photo = events[c.slug]?.images[0];
        const body = (
          <>
            <span className="text-muted">{c.date}</span>
            <span>
              <span className="h3 block text-2xl transition-colors group-hover:text-cobalt md:text-3xl">{c.name}</span>
              <span className="mt-3 flex items-center gap-2">
                {upcoming ? 'Upcoming' : <><Trophy size={18} className="text-cobalt" aria-label="Winner:" /> {c.winner}</>}
              </span>
            </span>
            {photo ? <img src={sized(photo, 480)} alt="" loading="lazy" className="aspect-video w-full max-w-64 rounded-2xl object-cover" /> : <span className="hidden md:block" />}
            {events[c.slug] && <ArrowRight className="hidden text-cobalt transition-transform group-hover:translate-x-1 md:block" />}
          </>
        );
        const layout = 'grid gap-4 py-8 md:grid-cols-[9rem_1fr_16rem_2rem] md:items-center md:gap-8';
        return (
          <li key={c.slug ?? c.name} className="border-t border-line">
            {events[c.slug] ? <Link to={`/leaderboard/${c.slug}`} className={`group ${layout}`}>{body}</Link> : <div className={layout}>{body}</div>}
          </li>
        );
      })}
    </ul>
  </section>
);

const Leaderboard = () => {
  const [params, setParams] = useSearchParams();
  const winners = params.get('tab') === 'past-winners';
  return (
    <>
      <PageHeader title="Club leaderboard" region={winners ? 'events' : 'leaderboard'}>
        Official ranking system, upcoming competition leaderboards, and past event champions at IIIT Manipur.
      </PageHeader>
      <div className="wrap py-12 md:py-16">
        <div className="seg mb-14" role="group" aria-label="View">
          <button type="button" aria-pressed={!winners} onClick={() => setParams({}, { replace: true })}>Leaderboard</button>
          <button type="button" aria-pressed={winners} onClick={() => setParams({ tab: 'past-winners' }, { replace: true })}>Past event winners</button>
        </div>
        {winners ? <PastWinners /> : <Rankings />}
      </div>
    </>
  );
};

export default Leaderboard;
