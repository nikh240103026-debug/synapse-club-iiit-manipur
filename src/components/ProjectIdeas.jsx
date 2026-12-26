import { useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import SmartLink from './SmartLink';
import { content } from '../lib/content';

const { projects: data } = content;

const LEVELS = [...new Set(data.projects.map((p) => p.level)), 'All'];

const ProjectIdeas = () => {
  const [level, setLevel] = useState(LEVELS[0]);
  const shown = data.projects.filter((p) => level === 'All' || p.level === level);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h2 className="h2">Projects that prove skill</h2>
          <p className="mt-4 text-lg">Each idea says what to build and what to show, so the work speaks for you.</p>
        </div>
        <div className="seg" role="group" aria-label="Project level">
          {LEVELS.map((l) => <button key={l} type="button" aria-pressed={l === level} onClick={() => setLevel(l)}>{l}</button>)}
        </div>
      </div>
      <ul className="mt-10 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((p) => (
          <li key={p.title} className="flex flex-col rounded-3xl bg-white p-6 md:p-7">
            <h3 className="h3 text-2xl">{p.title}</h3>
            <p className="mt-1 text-muted">{p.level}: {p.skills.join(', ')}</p>
            <p className="mt-4">{p.build}</p>
            <p className="mb-4 mt-3"><span className="font-semibold">Show:</span> {p.proof}</p>
            <SmartLink to={p.link} className="link mt-auto w-fit">{p.start} <ArrowUpRight size={18} /></SmartLink>
          </li>
        ))}
      </ul>
      <h3 className="h3 mt-12">Before you share a project, check it has</h3>
      <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
        {data.checklist.map((c) => <li key={c} className="flex items-center gap-2"><Check size={20} aria-hidden="true" /> {c}</li>)}
      </ul>
    </>
  );
};

export default ProjectIdeas;
