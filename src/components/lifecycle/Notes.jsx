import { useState } from 'react';
import { Check, Copy, KeyRound, Plus, TriangleAlert } from 'lucide-react';
import SmartLink from '../SmartLink';
import { highlight } from '../../lib/highlight';
import runs from '../../data/lifecycle/code.json';
import { Baselines, Calibration, Folds, GridOrRandom, Importance, Months, Rollout, Search, Skew, Window } from './figures';
import { Circle, Descent, Fit, Heatmap, Repair, Sampling, Split } from './demosA';
import { Depth, Drift, Live, Replay, Threshold } from './demosB';

const CHARTS = { months: Months, baselines: Baselines, importance: Importance, calibration: Calibration, search: Search };
const FIGURES = { window: Window, folds: Folds, search: GridOrRandom, skew: Skew, rollout: Rollout };

/** Each demo has a title and one line on what to do. */
const DEMOS = {
  fit: ['Is this a job for machine learning?', 'Think of an idea of your own and answer honestly.', Fit],
  sampling: ['Two samples of the same archive', 'Draw days and watch both estimates settle.', Sampling],
  repair: ['Find the faulty cells', 'Select everything that looks wrong.', Repair],
  heatmap: ['Eleven years of Imphal weather', 'Point at a day, or use the arrow keys.', Heatmap],
  circle: ['Is December far from January?', 'Move the day and compare both distances.', Circle],
  split: ['132 days, two ways to split them', 'Switch between the two and look at the neighbours.', Split],
  descent: ['Walk down the loss curve', 'Choose a step size, then run.', Descent],
  depth: ['From guessing to memorising', 'Let the tree grow and watch both scores.', Depth],
  threshold: ['Where would you draw the line?', 'Move the threshold and change what a miss costs.', Threshold],
  live: ['The finished model, live', 'Change the weather of today.', Live],
  drift: ['A humidity sensor goes wrong', 'Shift the sensor and watch the drift score.', Drift],
  replay: ['Is yearly retraining worth it?', 'Play the years one by one.', Replay],
};

/** Inline marks: **bold**, `code` and [text](link). */
const Text = ({ children }) =>
  children.split(/(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i} className="font-bold"><Text>{part.slice(2, -2)}</Text></strong>;
    if (part.startsWith('`')) return <code key={i} className="lc-inline">{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return <SmartLink key={i} to={link[2]} className="font-semibold underline decoration-2 underline-offset-4">{link[1]}</SmartLink>;
    return part;
  });

const TONES = { comment: 'text-white/65', string: 'text-mint', word: 'text-sky', number: 'text-sun', plain: '' };

const Code = ({ code, out, file, lang = 'python' }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* the browser refused: the text can still be selected */ }
  };
  return (
    <figure className="overflow-hidden rounded-[2rem] bg-ink text-white">
      <figcaption className="flex items-center justify-between gap-4 py-2 pl-6 pr-3 md:pl-8">
        <span className="text-white/75">{file ?? (lang === 'python' ? 'Python' : 'Text')}</span>
        <button type="button" onClick={copy} className="flex min-h-11 items-center gap-2 rounded-2xl px-4 font-semibold transition-colors hover:bg-white/15 focus-visible:outline-white">
          {copied ? <Check size={18} /> : <Copy size={18} />}<span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </figcaption>
      <pre tabIndex={0} className="lc-code overflow-x-auto px-6 pb-6 focus-visible:outline-white md:px-8">
        <code>{lang === 'python' ? highlight(code).map(([kind, text], i) => (kind === 'plain' ? text : <span key={i} className={TONES[kind]}>{text}</span>)) : code}</code>
      </pre>
      {out && (
        <div className="border-t border-white/20 px-6 py-5 md:px-8">
          <p className="mb-2 text-white/75">Output</p>
          <pre tabIndex={0} className="lc-code overflow-x-auto focus-visible:outline-white">{out}</pre>
        </div>
      )}
    </figure>
  );
};

const Flow = ({ steps, loop }) => (
  <figure className="rounded-[2rem] bg-surface p-5 md:p-7">
    <ol className="flex flex-col lg:flex-row">
      {steps.map(([title, detail], i) => (
        <li key={title} className="contents">
          {i > 0 && <span aria-hidden="true" className="lc-wire ml-10 h-9 w-[3px] shrink-0 lg:ml-0 lg:h-[3px] lg:w-auto lg:min-w-5 lg:grow lg:self-center" style={{ '--wait': `${i * 0.35}s` }} />}
          <span className="flex min-w-0 flex-col justify-center rounded-3xl bg-white px-5 py-4 lg:basis-40 lg:shrink lg:px-4">
            <span className="block font-display text-lg font-bold leading-tight">{title}</span>
            {detail && <span className="mt-1 block leading-snug text-muted">{detail}</span>}
          </span>
        </li>
      ))}
    </ol>
    {loop && <figcaption className="mt-4 font-semibold">Then start again from the first step.</figcaption>}
  </figure>
);

const Table = ({ rows: [head, ...body] }) => (
  <table className="lc-table">
    <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
    <tbody>
      {body.map((row, r) => <tr key={r}>{row.map((cell, i) => <td key={i} data-label={head[i]}>{cell && <span><Text>{cell}</Text></span>}</td>)}</tr>)}
    </tbody>
  </table>
);

const Note = ({ text, kind }) => {
  const trap = kind === 'trap';
  const Icon = trap ? TriangleAlert : KeyRound;
  return (
    <aside className={`lc-note flex max-w-[46rem] gap-4 rounded-3xl p-5 md:p-6 ${trap ? 'bg-coral' : 'bg-sun'}`}>
      <Icon className="mt-0.5 shrink-0" aria-label={trap ? 'Trap' : 'Remember'} role="img" />
      <p><Text>{text}</Text></p>
    </aside>
  );
};

const Framed = ({ children, caption }) => (
  <figure className="rounded-[2rem] bg-surface p-5 md:p-8">
    {children}
    {caption && <figcaption className="mt-5 max-w-[46rem]">{caption}</figcaption>}
  </figure>
);

const Demo = ({ id }) => {
  const [title, hint, Inner] = DEMOS[id];
  return (
    <section aria-label={title} className="tile min-w-0 bg-ink text-white">
      <h3 className="font-display text-[1.75rem] font-bold leading-tight tracking-tight">{title}</h3>
      <p className="mb-7 mt-1 text-lg text-white/80">{hint}</p>
      <Inner />
    </section>
  );
};

const Block = ({ b }) => {
  if (typeof b === 'string') return <p className="max-w-[46rem]"><Text>{b}</Text></p>;
  if (b.list) return <ul className="max-w-[46rem] list-disc space-y-2 pl-6 marker:text-cobalt">{b.list.map((t) => <li key={t}><Text>{t}</Text></li>)}</ul>;
  if (b.steps) return <ol className="max-w-[46rem] list-decimal space-y-2 pl-7 marker:font-bold marker:text-cobalt">{b.steps.map((t) => <li key={t}><Text>{t}</Text></li>)}</ol>;
  if (b.terms) return <dl className="max-w-[46rem] space-y-4">{b.terms.map(([t, d]) => <div key={t}><dt className="font-bold">{t}</dt><dd><Text>{d}</Text></dd></div>)}</dl>;
  if (b.table) return <Table rows={b.table} />;
  if (b.math) return <p className="overflow-x-auto whitespace-pre-wrap rounded-3xl bg-surface px-6 py-5 font-display text-xl font-semibold">{b.math}</p>;
  if (b.note) return <Note text={b.note} kind={b.kind} />;
  if (b.flow) return <Flow steps={b.flow} loop={b.loop} />;
  if (b.code) return <Code {...runs[b.code]} file={b.file} />;
  if (b.text) return <Code code={b.text} file={b.file} lang={b.lang ?? 'text'} />;
  if (b.demo) return <Demo id={b.demo} />;
  if (b.chart || b.fig) {
    const Picture = b.chart ? CHARTS[b.chart] : FIGURES[b.fig];
    return <Framed caption={b.caption}><Picture /></Framed>;
  }
  if (b.more) {
    return (
      <details className="group rounded-[2rem] border-2 border-ink">
        <summary className="flex min-h-14 list-none items-center justify-between gap-4 rounded-[2rem] px-6 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
          Go deeper: {b.more[0]} <Plus className="shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
        </summary>
        <div className="px-6 pb-7 pt-2"><Blocks list={b.more[1]} /></div>
      </details>
    );
  }
  return null;
};

export const Blocks = ({ list }) => <div className="space-y-7">{list.map((b, i) => <Block key={i} b={b} />)}</div>;
