import { useState } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import SmartLink from '../SmartLink';
import { useDone } from '../../lib/useDone';

const Question = ({ q: [question, options, right, why], n }) => {
  const [chosen, setChosen] = useState(null);
  return (
    <li>
      <p className="text-xl font-semibold">{n}. {question}</p>
      <ul className="mt-4 space-y-2">
        {options.map((o, i) => {
          const shown = chosen !== null && (i === right || i === chosen);
          return (
            <li key={o}>
              <button
                type="button" aria-pressed={chosen === i} onClick={() => setChosen(i)}
                className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-5 py-2.5 text-left font-medium text-ink transition-colors focus-visible:outline-white ${shown ? (i === right ? 'bg-mint' : 'bg-coral') : 'bg-white hover:bg-sun'}`}
              >
                {o}{shown && (i === right ? <Check className="shrink-0" aria-label="Right" /> : <X className="shrink-0" aria-label="Not right" />)}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 min-h-14" aria-live="polite">{chosen !== null && <><strong>{chosen === right ? 'Right. ' : 'Not quite. '}</strong>{why}</>}</p>
    </li>
  );
};

/** Closes every stage: mistakes, checklist, questions and further reading. */
const Review = ({ stage, notes }) => {
  const [ticks, toggle] = useDone('mldlc-checks');
  return (
    <div className="space-y-3">
      <div className="pb-9">
        <h2 className="h2">Before you go on</h2>
        <h3 className="h3 mt-8">Common mistakes</h3>
        <ul className="mt-3 grid gap-x-8 md:grid-cols-2">
          {notes.mistakes.map(([bad, good]) => (
            <li key={bad} className="border-t border-line py-4">
              <span className="flex gap-3"><X className="mt-0.5 shrink-0 text-muted" size={20} aria-label="Mistake" />{bad}</span>
              <span className="mt-1.5 flex gap-3 font-semibold"><Check className="mt-0.5 shrink-0 text-cobalt" size={20} aria-label="Better" />{good}</span>
            </li>
          ))}
        </ul>
      </div>
      <section className="tile" style={{ background: stage.phase.color }}>
        <h3 className="h2 text-[2rem]">Checklist for your own project</h3>
        <ul className="mt-6 grid gap-x-8 gap-y-1 md:grid-cols-2">
          {notes.check.map((text, i) => {
            const id = `${stage.id}-${i}`;
            return (
              <li key={id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-4 text-lg">
                  <input type="checkbox" checked={ticks.includes(id)} onChange={() => toggle(id)} className="peer sr-only" />
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-[3px] border-ink bg-white text-white peer-checked:bg-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"><Check size={20} strokeWidth={3.5} aria-hidden="true" /></span>
                  {text}
                </label>
              </li>
            );
          })}
        </ul>
        <p className="mt-5">Your ticks are kept in this browser only.</p>
      </section>
      <section className="tile bg-cobalt text-white">
        <h3 className="h2 text-[2rem]">Test yourself</h3>
        <ol className="mt-7 grid gap-x-6 gap-y-8 xl:grid-cols-3">{notes.quiz.map((q, i) => <Question key={q[0]} q={q} n={i + 1} />)}</ol>
      </section>
      <section className="pt-9">
        <h3 className="h3">Read more</h3>
        <ul className="mt-3">
          {notes.read.map(([title, url, about]) => (
            <li key={url} className="border-t border-line">
              <SmartLink to={url} className="group flex justify-between gap-4 py-4">
                <span><span className="block text-lg font-semibold underline-offset-4 group-hover:underline">{title}</span><span className="block text-muted">{about}</span></span>
                <ArrowUpRight className="mt-1 shrink-0" aria-hidden="true" />
              </SmartLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default Review;
