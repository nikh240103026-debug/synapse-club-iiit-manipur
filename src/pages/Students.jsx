import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import LevelTag from '../components/student/LevelTag';
import { call, configured } from '../lib/supabase';
import { LEVELS, MILESTONES, PARTS } from '../lib/students';

const RULES = [
  'Only your own commits count, in public repositories, from the day you add the project.',
  'Up to 5 commits a day count for each project, so steady work beats one busy night.',
  'Merge commits are left out. Commits copied into another tracked project count once.',
];

const Directory = () => {
  const [students, setStudents] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { call('public_students').then(setStudents, () => setFailed(true)); }, []);
  if (failed) return <p className="mt-6 text-lg">The list could not be loaded. Refresh the page to try again.</p>;
  if (!students) return <p role="status" className="mt-6 text-lg">Loading students</p>;
  if (!students.length) return <p className="mt-6 text-lg">No public profiles yet. Yours could be the first.</p>;
  return (
    <ul className="mt-8 grid gap-x-10 md:grid-cols-2">
      {students.map((s) => (
        <li key={s.handle} className="border-t border-line">
          <Link to={`/students/${s.handle}`} className="group flex items-center justify-between gap-4 py-5">
            <span className="min-w-0">
              <span className="block break-words text-xl font-semibold underline-offset-4 group-hover:underline">{s.name}</span>
              <span className="block text-muted">{[s.branch, s.batch, `${s.milestones} ${s.milestones === 1 ? 'milestone' : 'milestones'}`].filter(Boolean).join(', ')}</span>
            </span>
            <span className="flex shrink-0 items-center gap-4">
              <LevelTag strength={s.strength} />
              <span className="font-display text-3xl font-bold tabular-nums">{s.strength}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};

const Students = () => (
  <>
    <PageHeader title="Student profiles" region="leaderboard">
      Build on GitHub, prove your skills, and watch your profile get stronger.
      <span className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><Link to="/profile" className="btn btn-dark">Open my profile</Link><Link to="/showcase" className="link">See finished projects</Link></span>
    </PageHeader>

    <section className="wrap py-16 md:py-24">
      <h2 className="h2">How strength is counted</h2>
      <ul className="mt-8 grid gap-x-8 gap-y-6 md:grid-cols-3">
        {PARTS.map((p) => (
          <li key={p.id} className="border-t-2 border-ink pt-4">
            <h3 className="h3 text-2xl">{p.name}</h3>
            <p className="mt-1 font-semibold">Up to {p.max} points</p>
            <p className="mt-2 text-muted">{p.how}</p>
          </li>
        ))}
      </ul>
      <h2 className="h2 mt-16">Five profile levels</h2>
      <ol className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {LEVELS.map((l) => (
          <li key={l.name} className="rounded-3xl p-5" style={{ background: l.color }}>
            <p className="h3 text-2xl">{l.name}</p>
            <p className="mt-8">{l.from ? `From ${l.from} points` : 'Where everyone starts'}</p>
          </li>
        ))}
      </ol>
    </section>

    <div className="px-2 sm:px-3">
      <section className="tile mx-auto max-w-[86rem] bg-ink text-white">
        <h2 className="h2">Five milestones for every project</h2>
        <ol className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {MILESTONES.map((m) => (
            <li key={m.badge} className="border-t-2 border-white/40 pt-4">
              <p className="h3 text-2xl">{m.badge} badge</p>
              <p className="mt-1 font-semibold text-sun">{m.at} counted commits</p>
              <p className="mt-2 text-white/85">{m.focus}</p>
            </li>
          ))}
        </ol>
        <h3 className="h3 mt-12">What counts as a commit</h3>
        <ul className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-3">
          {RULES.map((r) => <li key={r} className="text-white/85">{r}</li>)}
        </ul>
      </section>
    </div>

    <section className="wrap py-16 md:py-24">
      <h2 className="h2">Students</h2>
      {configured ? <Directory /> : <p className="mt-6 text-lg">Student sign-in opens soon.</p>}
    </section>
  </>
);

export default Students;
