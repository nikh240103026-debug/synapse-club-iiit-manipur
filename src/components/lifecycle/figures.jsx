import { useState } from 'react';
import data from '../../data/lifecycle/rain.json';
import { line } from '../../lib/plot';
import { Plot } from './Plot';

const INK = 'var(--color-ink)';
const COBALT = 'var(--color-cobalt)';
const LINE = 'var(--color-line)';

/* Charts of real results */
const Bars = ({ rows, max, show }) => (
  <ul className="space-y-2.5">
    {rows.map(([name, v]) => (
      <li key={name} className="grid grid-cols-[minmax(7rem,12rem)_1fr] items-center gap-4">
        <span>{name}</span>
        <span className="flex items-center gap-3">
          <span className="h-6 min-w-1 rounded-r-md bg-cobalt" style={{ width: `${(v / max) * 80}%` }} />
          <span className="tabular-nums">{show(v)}</span>
        </span>
      </li>
    ))}
  </ul>
);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const Months = () => (
  <Plot height={250} label="Share of rainy days per month: highest in July with 71%, lowest in January with 3%">
    {(w) => data.byMonth.map(([v], i) => {
      const step = w / 12;
      const h = v * 270;
      return (
        <g key={i}>
          <path d={`M${i * step + 2} 218V${218 - h + 4}q0 -4 4 -4H${(i + 1) * step - 6}q4 0 4 4V218Z`} fill={COBALT} />
          <text x={(i + 0.5) * step} y={210 - h} textAnchor="middle" fontSize={w < 420 ? 11 : 14} fill={INK}>{Math.round(v * 100)}%</text>
          <text x={(i + 0.5) * step} y="242" textAnchor="middle" fontSize={w < 420 ? 11 : 14} fill={INK}>{MONTHS[i]}</text>
        </g>
      );
    })}
  </Plot>
);

const Dots = ({ height, label, points, X, Y, frame, note }) => {
  const [on, setOn] = useState(null);
  return (
    <div>
      <Plot height={height} label={label}>
        {(w) => (
          <>
            {frame(w)}
            {points.map((p, i) => (
              <g key={i} onPointerEnter={() => setOn(i)}>
                <circle cx={X(p, w)} cy={Y(p)} r="16" fill="transparent" />
                <circle cx={X(p, w)} cy={Y(p)} r={on === i ? 9 : 6} fill={COBALT} stroke="var(--color-surface)" strokeWidth="2" />
              </g>
            ))}
          </>
        )}
      </Plot>
      <p className="mt-2 min-h-7">{on === null ? 'Point at a dot to read its values.' : note(points[on])}</p>
    </div>
  );
};

export const Calibration = () => {
  const x = (v, w) => 44 + v * (w - 60);
  const y = (v) => 284 - v * 270;
  return (
    <div className="mx-auto max-w-lg">
      <Dots
        height={330} label="Forecast chance against observed share of rainy days" points={data.calibration}
        X={(p, w) => x(p[1], w)} Y={(p) => y(p[2])}
        note={(p) => `${p[0]} days: forecast ${Math.round(p[1] * 100)}%, it rained on ${Math.round(p[2] * 100)}%`}
        frame={(w) => (
          <>
            {[0, 0.5, 1].map((v) => <g key={v} fontSize="14" fill={INK}><path d={`M44 ${y(v)}H${w}`} stroke={LINE} /><text x="36" y={y(v) + 5} textAnchor="end">{v * 100}%</text><text x={x(v, w)} y="306" textAnchor="middle">{v * 100}%</text></g>)}
            <path d={`M${x(0, w)} ${y(0)}L${x(1, w)} ${y(1)}`} stroke={INK} strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
            <path d={line(data.calibration.map((p) => [x(p[1], w), y(p[2])]))} fill="none" stroke={COBALT} strokeWidth="2.5" />
            <text x="44" y="12" fontSize="14" fill={INK}>It rained</text><text x={w} y="326" textAnchor="end" fontSize="14" fill={INK}>The model said</text>
          </>
        )}
      />
    </div>
  );
};

const scores = data.search.map((r) => r[2]);
const [LOW, HIGH] = [Math.min(...scores), Math.max(...scores)];
export const Search = () => {
  const x = (v, w) => 58 + ((Math.log10(v) + 2) / (Math.log10(0.3) + 2)) * (w - 80);
  const y = (v) => 226 - ((v - LOW) / (HIGH - LOW)) * 200;
  return (
    <Dots
      height={270} label="Brier score for 40 random settings against the learning rate" points={data.search}
      X={(p, w) => x(p[0], w)} Y={(p) => y(p[2])}
      note={(p) => `Learning rate ${p[0]}, depth ${p[1]}: Brier score ${p[2]}`}
      frame={(w) => (
        <g fontSize="14" fill={INK}>
          {[LOW, HIGH].map((v) => <g key={v}><path d={`M58 ${y(v)}H${w}`} stroke={LINE} /><text x="50" y={y(v) + 5} textAnchor="end">{v.toFixed(3)}</text></g>)}
          {[0.01, 0.03, 0.1, 0.3].map((v) => <text key={v} x={x(v, w)} y="260" textAnchor="middle">{v}</text>)}
        </g>
      )}
    />
  );
};

export const Baselines = () => <Bars rows={[['Always the average', 0.191], ['Same as today', 0.168], ['Average for the month', 0.16], ['Logistic regression', 0.137]]} max={0.191} show={(v) => v.toFixed(3)} />;
export const Importance = () => <Bars rows={data.importance.map(([n, v]) => [n.replace('_', ' '), v])} max={data.importance[0][1]} show={(v) => v.toFixed(3)} />;

/* Diagrams */
export const Window = () => (
  <div className="grid grid-cols-9 gap-1.5 text-center text-sm">
    {['−6', '−5', '−4', '−3', '−2', '−1', 'Today', '', 'Tomorrow'].map((d, i) => (d
      ? <div key={i}><div className="flex aspect-square items-center justify-center rounded-xl text-lg font-bold sm:text-2xl" style={{ background: i === 8 ? 'var(--color-coral)' : i === 6 ? COBALT : 'var(--color-sky)', color: i === 6 ? '#fff' : INK }}>{i === 8 ? '?' : ''}</div><span className="mt-1.5 block whitespace-nowrap max-sm:text-[11px]">{d}</span></div>
      : <div key={i} className="flex justify-center"><span className="h-full border-l-4 border-dotted border-ink" /></div>))}
    <p className="col-span-7 mt-3 border-t-4 border-cobalt pt-2 text-left">wet_7d looks at seven days</p><span className="col-span-2" />
    <span className="col-span-4" /><p className="col-span-5 mt-1 text-left"><span className="block w-[56%] border-t-4 border-cobalt" /><span className="block pt-2">rain_3d looks at three</span></p>
  </div>
);

const Cells = ({ rows }) => (
  <div className="space-y-1.5" aria-hidden="true">
    {rows.map((row, i) => <div key={i} className="flex gap-1.5">{row.map((v, k) => <span key={k} className="h-9 grow basis-0 rounded-lg" style={{ background: ['var(--color-line)', 'var(--color-sky)', 'var(--color-coral)'][v] }} />)}</div>)}
  </div>
);
export const Folds = () => (
  <div>
    <div className="grid gap-8 md:grid-cols-2">
      <Cells rows={[0, 1, 2, 3, 4].map((i) => [0, 1, 2, 3, 4].map((k) => (k === i ? 2 : 1)))} />
      <Cells rows={[1, 2, 3, 4, 5].map((i) => [0, 1, 2, 3, 4, 5].map((k) => (k < i ? 1 : k === i ? 2 : 0)))} />
    </div>
    <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
      {[['var(--color-sky)', 'Learn'], ['var(--color-coral)', 'Exam'], [LINE, 'Not used yet']].map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded" style={{ background: c }} />{t}</li>)}
    </ul>
  </div>
);

const TRIES = [[0.12, 0.62], [0.24, 0.2], [0.35, 0.86], [0.46, 0.45], [0.58, 0.1], [0.66, 0.72], [0.77, 0.34], [0.86, 0.93], [0.95, 0.55]];
export const GridOrRandom = () => (
  <div className="grid gap-8 sm:grid-cols-2">
    {[['Grid', [0.17, 0.5, 0.83].flatMap((a) => [0.17, 0.5, 0.83].map((b) => [a, b]))], ['Random', TRIES]].map(([name, pts]) => (
      <div key={name}>
        <p className="h3 mb-3">{name}</p>
        <svg viewBox="0 0 240 250" className="w-full max-w-80" role="img" aria-label={`${name}: nine trials`}>
          <path d="M0 62 C70 62 100 60 140 26 C158 4 172 4 190 30 C205 56 225 62 240 62" fill="none" stroke={INK} strokeWidth="4" />
          <rect y="72" width="240" height="160" rx="18" fill="#fff" />
          {pts.map(([a, b], i) => <g key={i}><path d={`M${a * 240} 72V${84 + b * 136}`} stroke={LINE} strokeWidth="2" /><circle cx={a * 240} cy={84 + b * 136} r="8" fill={COBALT} /></g>)}
          <text x="120" y="248" textAnchor="middle" fontSize="13" fill={INK}>The setting that matters →</text>
        </svg>
      </div>
    ))}
  </div>
);

const Block = ({ children, tone = 'bg-white' }) => <span className={`flex min-h-14 items-center justify-center rounded-2xl px-3 py-2 text-center font-semibold leading-tight ${tone}`}>{children}</span>;
export const Skew = () => (
  <div className="grid gap-8 md:grid-cols-2">
    <div>
      <p className="h3 mb-3">Risky</p>
      <div className="grid grid-cols-2 gap-2"><Block>Training</Block><Block>Live service</Block><Block tone="bg-sun">Features, version A</Block><Block tone="bg-coral">Features, version B</Block><Block>0.90 in the test</Block><Block>0.71 in reality</Block></div>
    </div>
    <div>
      <p className="h3 mb-3">Safe</p>
      <div className="grid grid-cols-2 gap-2"><Block>Training</Block><Block>Live service</Block><span className="col-span-2"><Block tone="bg-mint">rain_features.py, used by both</Block></span><Block>0.90 in the test</Block><Block>Close to 0.90</Block></div>
    </div>
    <p className="md:col-span-2">The scores in this picture are made up to show the effect.</p>
  </div>
);

export const Rollout = () => (
  <ol className="grid gap-3 sm:grid-cols-4">
    {[['Shadow', 0], ['Canary', 5], ['Half', 50], ['Everyone', 100]].map(([name, share]) => (
      <li key={name}>
        <span className="relative block h-36 overflow-hidden rounded-2xl bg-white max-sm:h-16">
          <span className="absolute inset-x-0 bottom-0 bg-mint" style={{ height: `${share}%` }} />
          <span className="absolute left-4 top-3 font-display text-3xl font-bold">{share}%</span>
        </span>
        <span className="mt-2 block font-semibold">{name}</span>
      </li>
    ))}
  </ol>
);
