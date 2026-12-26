import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ExplainDemo from '../components/ExplainDemo';
import PageHeader from '../components/PageHeader';
import ProgrammeList from '../components/ProgrammeList';
import { programmes, pointRules } from '../lib/programmes';
import { content } from '../lib/content';

const { leaderboard } = content;

const xai = programmes.find((p) => p.id === 'xai-spotlight');
const points = programmes.find((p) => p.id === 'points');
const leader = leaderboard.weekly[0];

const STEPS = [
  ['Take part', 'Join sessions, contests and hackathons.'],
  ['Earn XP', 'Your points are added to your total.'],
  ['Climb', 'Rankings are published weekly and monthly.'],
];

const Programmes = () => (
  <>
    <PageHeader title="What makes us SYNAPSE" region="programmes">
      The sessions, systems and habits that turn curiosity about AI into skill.
    </PageHeader>

    <section className="wrap pb-10 pt-16 md:pt-24">
      <ProgrammeList detailed />
    </section>

    <div className="space-y-3 px-2 sm:px-3">
      {xai && (
        <section id={xai.id} className="tile mx-auto max-w-[86rem] bg-ink text-white">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
            <div>
              <h2 className="h1 text-[clamp(2.5rem,5vw,4.5rem)]">{xai.name}</h2>
              <p className="mt-6 text-lg text-white/85">{xai.description}</p>
              <h3 className="h3 mt-10">Ideas from the field</h3>
              <ul className="mt-3">
                {xai.topics.map((t) => <li key={t} className="border-t border-white/20 py-3">{t}</li>)}
              </ul>
              <p className="mt-8 text-white/85">
                The demo is a real network that learned X and O in your browser a moment ago. To explain an answer it flips
                each square in turn and checks how much its opinion changes. That method is called occlusion.
              </p>
            </div>
            <ExplainDemo />
          </div>
        </section>
      )}

      {points && (
        <section id={points.id} className="tile mx-auto max-w-[86rem] bg-sun">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="h2">{points.name}</h2>
              <p className="mt-4 text-lg">{points.description}</p>
            </div>
            <Link to="/leaderboard" className="btn btn-dark">See the leaderboard <ArrowRight size={18} /></Link>
          </div>
          <ol className="mt-10 grid gap-x-8 gap-y-6 md:grid-cols-3">
            {STEPS.map(([title, text]) => (
              <li key={title} className="border-t-2 border-ink pt-5">
                <h3 className="h3 text-2xl">{title}</h3>
                <p className="mt-1">{text}</p>
              </li>
            ))}
          </ol>
          {pointRules.length > 0 && (
            <dl className="mt-10 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {pointRules.map((r) => (
                <div key={r.action} className="flex items-baseline justify-between gap-4 border-t border-ink/25 py-4">
                  <dt>{r.action}</dt>
                  <dd className="font-display text-2xl font-bold tabular-nums">+{r.points}</dd>
                </div>
              ))}
            </dl>
          )}
          {leader && (
            <p className="mt-10 text-lg">
              Leading the weekly ranking: <strong>{leader.name}</strong> with <strong>{leader.points} XP</strong>.
            </p>
          )}
        </section>
      )}
    </div>
  </>
);

export default Programmes;
