import { Check, ExternalLink } from 'lucide-react';
import { LEVELS, MILESTONES, PARTS, PASS, SKILLS, levelOf } from '../../lib/students';
import LevelTag from './LevelTag';

/** Name, level and strength, with the points that make it up. */
export const Strength = ({ student }) => {
  const next = LEVELS[LEVELS.indexOf(levelOf(student.strength)) + 1];
  return (
    <section className="tile bg-ink text-white">
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div>
          <p className="flex flex-wrap gap-2">
            <LevelTag strength={student.strength} className="text-lg" />
            {student.designation && <span className="rounded-xl bg-white px-3 py-1 text-lg font-semibold text-ink">{student.designation}, SYNAPSE</span>}
          </p>
          <h1 className="h1 mt-5 break-words text-[clamp(2.5rem,6vw,5rem)]">{student.name}</h1>
          <p className="mt-4 text-lg text-white/85">
            {[student.branch, student.batch && `Class of ${student.batch}`].filter(Boolean).join(', ')}
          </p>
          {student.bio && <p className="mt-2 max-w-xl break-words text-lg">{student.bio}</p>}
          {student.github && (
            <a href={`https://github.com/${student.github}`} target="_blank" rel="noopener noreferrer" className="link mt-2">
              github.com/{student.github} <ExternalLink size={16} />
            </a>
          )}
        </div>
        <div>
          <p className="flex items-baseline gap-3">
            <span className="font-display text-8xl font-extrabold leading-none tracking-tight tabular-nums">{student.strength}</span>
            <span className="text-lg text-white/85">/ 100 profile strength</span>
          </p>
          <p className="mt-3 text-white/85">
            {next ? `${next.from - student.strength} points to ${next.name}` : 'You have reached the top level'}
          </p>
          <ul className="mt-6 space-y-4">
            {PARTS.map((p) => (
              <li key={p.id}>
                <p className="flex justify-between gap-4">
                  {p.name} <span className="font-semibold tabular-nums">{student.parts[p.id]} / {p.max}</span>
                </p>
                <span className="mt-1.5 block h-3 rounded-r bg-white/15" aria-hidden="true">
                  <span className="block h-full rounded-r bg-mint" style={{ width: `${(student.parts[p.id] / p.max) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

/** One tracked repository and how far it has come. */
export const Project = ({ project, children }) => {
  const next = MILESTONES[project.milestones];
  return (
    <li className="flex flex-col rounded-3xl bg-white p-6 text-ink md:p-7">
      <h3 className="h3 break-words text-2xl">{project.title}</h3>
      <a href={`https://github.com/${project.repo}`} target="_blank" rel="noopener noreferrer" className="link w-fit max-w-full break-all">
        {project.repo}
      </a>
      <ol className="mt-4 grid grid-cols-5 gap-1.5" aria-label={`${project.milestones} of ${MILESTONES.length} milestones complete`}>
        {MILESTONES.map((m, i) => {
          const from = MILESTONES[i - 1]?.at ?? 0;
          const filled = Math.min(1, Math.max(0, (project.counted - from) / (m.at - from)));
          return (
            <li key={m.badge}>
              <span className="block h-3 overflow-hidden rounded bg-line">
                <span className="block h-full bg-cobalt" style={{ width: `${filled * 100}%` }} />
              </span>
              <span className={`mt-2 flex flex-wrap items-center gap-x-1 text-xs sm:text-sm ${filled === 1 ? 'font-semibold' : 'text-muted'}`}>
                {m.badge} {filled === 1 && <Check size={14} aria-label="complete" />}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4">
        {next ? (
          <><strong>{next.at - project.counted} more counted commits</strong> to {next.badge}. {next.focus}.</>
        ) : 'All five milestones complete.'}
      </p>
      <p className="mt-1 text-muted">{project.counted} counted of {project.commits} commits</p>
      {project.note && <p role="alert" className="mt-3 rounded-xl bg-coral px-4 py-2">{project.note}</p>}
      {children}
    </li>
  );
};

/** Each day of the last twelve weeks, darker for more commits. */
export const Activity = ({ days }) => {
  const today = new Date();
  const list = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(today.getTime() - (83 - i) * 86400000);
    const key = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    return { key, n: days[key] ?? 0 };
  });
  const total = list.reduce((sum, d) => sum + d.n, 0);
  return (
    <div>
      <p className="text-lg"><strong>{total} commits</strong> to tracked projects in the last 12 weeks</p>
      <div role="img" aria-label={`${total} commits in the last 12 weeks`} className="mt-4 grid max-w-xl grid-flow-col grid-rows-7 gap-1">
        {list.map((d) => (
          <span
            key={d.key}
            title={`${d.key}: ${d.n} ${d.n === 1 ? 'commit' : 'commits'}`}
            className="aspect-square rounded"
            style={{ background: d.n ? `color-mix(in srgb, var(--color-ink) ${Math.min(100, 25 + d.n * 15)}%, var(--color-mint))` : 'rgb(255 255 255 / 0.55)' }}
          />
        ))}
      </div>
    </div>
  );
};

export const TestResults = ({ tests }) => {
  const taken = SKILLS.filter((s) => s.id in tests);
  if (!taken.length) return <p>No skill tests taken yet.</p>;
  return (
    <ul>
      {taken.map((s) => (
        <li key={s.id} className="flex justify-between gap-4 border-t border-ink/25 py-4 text-lg">
          {s.name} <strong className="tabular-nums">{tests[s.id]}%{tests[s.id] >= PASS ? '' : ', not passed yet'}</strong>
        </li>
      ))}
    </ul>
  );
};
