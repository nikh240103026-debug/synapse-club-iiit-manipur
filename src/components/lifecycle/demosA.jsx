import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { prefersReducedMotion } from '../../lib/motion';
import data from '../../data/lifecycle/rain.json';
import { CORAL, line, MINT, SKY, SUN } from '../../lib/plot';
import { Act, Choice, Key, Plot, Slider } from './Plot';

const pct = (v) => `${Math.round(v * 100)}%`;
const START = Date.UTC(2015, 0, 1);
const dateOf = (i) => new Date(START + i * 864e5);
const showDate = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/* 1. Is this a machine learning problem? */
const ASK = [
  ['Will somebody act differently because of the answer?', 'Then nobody needs the prediction. Find the decision first.'],
  ['Is the rule too messy to write down by hand?', 'Then write the rule. It will be exact, cheap and easy to explain.'],
  ['Do you have, or can you collect, examples with known answers?', 'Then start by collecting. Until then, use expert knowledge or a simple rule.'],
  ['Is an occasional mistake acceptable?', 'Then a model must not decide alone. Let it suggest, and let a person decide.'],
];
export const Fit = () => {
  const [step, setStep] = useState(0);
  const [stopped, setStopped] = useState(false);
  const over = stopped || step === ASK.length;
  return (
    <div>
      <ol className="grid grid-cols-4 gap-2" aria-hidden="true">
        {ASK.map((_, i) => <li key={i} className="h-3 rounded-full transition-colors" style={{ background: i < step ? MINT : i === step && stopped ? CORAL : 'rgb(255 255 255 / 0.2)' }} />)}
      </ol>
      <div className="mt-8 min-h-40" aria-live="polite">
        {!over && <p className="h3 text-3xl">{ASK[step][0]}</p>}
        {stopped && <><p className="h3 text-3xl">Not yet a job for ML</p><p className="mt-3 text-lg">{ASK[step][1]}</p></>}
        {!stopped && over && <><p className="h3 text-3xl">Machine learning is worth a try</p><p className="mt-3 text-lg">Four times yes. Now define the target, and set a simple baseline before you train anything.</p></>}
      </div>
      <div className="mt-6 flex gap-3">
        {over
          ? <Act onClick={() => { setStep(0); setStopped(false); }}><RotateCcw size={18} /> Try another idea</Act>
          : <><Act onClick={() => setStep(step + 1)}><Check size={18} /> Yes</Act><Act onClick={() => setStopped(true)}><X size={18} /> No</Act></>}
      </div>
    </div>
  );
};

/* 2. Fair and unfair samples from the real archive */
const WET = data.rain.map((v) => v >= 25);
const TRUTH = WET.filter(Boolean).length / WET.length;
const MONSOON = WET.map((_, i) => i).filter((i) => { const m = dateOf(i).getUTCMonth(); return m >= 5 && m <= 8; });
const drawMore = (old, count) => {
  const add = (track, choose) => {
    let { n, wet } = track.at(-1);
    const next = [...track];
    for (let i = 0; i < count; i++) { n += 1; wet += WET[choose()]; if (count < 50 || i % 5 === 4) next.push({ n, wet }); }
    return next;
  };
  return {
    fair: add(old.fair, () => Math.floor(Math.random() * WET.length)),
    skewed: add(old.skewed, () => MONSOON[Math.floor(Math.random() * MONSOON.length)]),
  };
};
const EMPTY = { fair: [{ n: 0, wet: 0 }], skewed: [{ n: 0, wet: 0 }] };
export const Sampling = () => {
  const [s, setS] = useState(() => drawMore(EMPTY, 10));
  const { n, wet } = s.fair.at(-1);
  const bad = s.skewed.at(-1);
  return (
    <div>
      <Key items={[[SKY, 'Days from the whole year'], [CORAL, 'Days from the monsoon only']]} />
      <Plot height={280} className="mt-6" label={`Estimated share of rainy days after ${n} draws`}>
        {(w) => {
          const X = (v) => 44 + (v / n) * (w - 60);
          const Y = (v) => 256 - v * 236;
          return (
            <>
              {[0, 0.5, 1].map((v) => <g key={v}><path d={`M44 ${Y(v)}H${w}`} stroke="#fff" opacity="0.18" /><text x="36" y={Y(v) + 5} textAnchor="end" fill="#fff" fontSize="14">{pct(v)}</text></g>)}
              <path d={`M44 ${Y(TRUTH)}H${w}`} stroke="#fff" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
              <text x={w} y={Y(TRUTH) + 22} textAnchor="end" fill="#fff" fontSize="14">Truth: {pct(TRUTH)}</text>
              {[[s.skewed, CORAL], [s.fair, SKY]].map(([t, c]) => <path key={c} d={line(t.slice(1).map((p) => [X(p.n), Y(p.wet / p.n)]))} fill="none" stroke={c} strokeWidth="3" strokeLinejoin="round" />)}
            </>
          );
        }}
      </Plot>
      <p className="mt-4 text-lg" aria-live="polite">After {n} days each: the fair sample says <strong>{pct(wet / n)}</strong>, the monsoon sample says <strong>{pct(bad.wet / bad.n)}</strong>.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Act onClick={() => setS(drawMore(s, 10))} disabled={n > 4000}>Draw 10 days</Act>
        <Act onClick={() => setS(drawMore(s, 300))} disabled={n > 4000}>Draw 300 days</Act>
        <Act onClick={() => setS(drawMore(EMPTY, 10))}><RotateCcw size={18} /> Start again</Act>
      </div>
    </div>
  );
};

/* 3. Find the faulty cells. Rows are real days from 2024, damaged on purpose. */
const COLS = ['Day', 'Warmest °C', 'Coldest °C', 'Rain mm', 'Humidity %'];
const ROWS = [
  ['26 May', '29.1', '23.3', '13.0', '89'],
  ['27 May', '25.1', '22.9', '66.2', '97'],
  ['28 May', '24.8', '22.8', '97.2', '98'],
  ['29 May', '27.1', '72.7', '4.9', '91'],
  ['30 May', '−999', '22.0', '2.3', '89'],
  ['31 May', '29.6', '22.7', '3.0', '85'],
  ['31 May', '29.6', '22.7', '3.0', '85'],
  ['1 June', '30.5', '23.0', '0.9', ''],
  ['2 June', '30.3', '22.7', '−0.9', '82'],
];
const FAULTS = {
  '3-2': '72.7 °C at night is impossible. It is 22.6 °C written in Fahrenheit.',
  '4-1': '−999 is an error code. The sensor did not answer.',
  '6-0': 'This day appears twice. The message was probably sent again.',
  '7-4': 'Empty. Ask why before you fill it in.',
  '8-3': 'Rain cannot be negative. Perhaps a typing error, perhaps a faulty gauge. Mark it as missing.',
};
const DECOY = { key: '2-3', text: 'Real! On 28 May 2024 the remains of cyclone Remal brought heavy rain and floods to Manipur. Deleting this value would delete the most important day.' };
export const Repair = () => {
  const [seen, setSeen] = useState([]);
  const [last, setLast] = useState(null);
  const found = seen.filter((k) => FAULTS[k]).length;
  const total = Object.keys(FAULTS).length;
  const pick = (key) => { setLast(key); setSeen((old) => (old.includes(key) ? old : [...old, key])); };
  const message = last === null ? `${total} cells are faulty. One odd value is perfectly real.` : FAULTS[last] ?? (last === DECOY.key ? DECOY.text : 'This value is plausible. Keep looking.');
  return (
    <div>
      <div className="grid grid-cols-[1.25fr_1fr_1fr_1fr_1fr] gap-1.5" role="group" aria-label="Weather table with faults">
        {COLS.map((c) => <span key={c} className="flex items-end pb-1 text-sm leading-tight text-white/80">{c}</span>)}
        {ROWS.map((row, r) => row.map((v, c) => {
          const key = `${r}-${c}`;
          const hit = seen.includes(key);
          const color = !hit ? undefined : FAULTS[key] ? CORAL : key === DECOY.key ? MINT : 'rgb(255 255 255 / 0.3)';
          return (
            <button key={key} type="button" aria-pressed={hit} onClick={() => pick(key)} aria-label={`${COLS[c]}, row ${r + 1}: ${v || 'empty'}`}
              className={`min-h-11 rounded-xl px-2 text-left font-medium tabular-nums transition-colors sm:px-3 ${hit && color !== 'rgb(255 255 255 / 0.3)' ? 'text-ink' : ''} ${hit ? '' : 'bg-white/10 hover:bg-white/25'}`}
              style={{ background: color }}>{v}</button>
          );
        }))}
      </div>
      <p className="mt-5 min-h-20 text-lg" aria-live="polite"><strong>{found} of {total} found. </strong>{message}{found === total && ' That was the last one. Well done.'}</p>
    </div>
  );
};

/* 4. Eleven years of weather */
const LAYERS = {
  rain: { name: 'Rain', color: [124, 200, 255], at: (i) => Math.min(1, Math.sqrt(data.rain[i] / 400)), text: (i) => `${data.rain[i] / 10} mm of rain`, ends: ['Dry', '40 mm or more'] },
  tmax: { name: 'Warmest', color: [255, 111, 97], at: (i) => (data.tmax[i] / 10 - 14) / 22, text: (i) => `up to ${data.tmax[i] / 10} °C`, ends: ['14 °C', '36 °C'] },
  hum: { name: 'Humidity', color: [61, 219, 164], at: (i) => (data.hum[i] - 45) / 54, text: (i) => `${data.hum[i]}% humidity`, ends: ['45%', '99%'] },
};
const YEARS = Array.from({ length: 11 }, (_, i) => 2015 + i);
const dayIndex = (year, day) => Math.round((Date.UTC(year, 0, 1) - START) / 864e5) + day;
const shade = (c, t) => c.map((v, k) => [36, 31, 74][k] + (v - [36, 31, 74][k]) * Math.max(0, Math.min(1, t)));
export const Heatmap = () => {
  const canvas = useRef(null);
  const [layer, setLayer] = useState('rain');
  const [at, setAt] = useState({ year: 9, day: 150 });
  const L = LAYERS[layer];
  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    const img = ctx.createImageData(365, 11);
    YEARS.forEach((y, r) => {
      for (let d = 0; d < 365; d++) img.data.set([...shade(L.color, L.at(dayIndex(y, d))), 255], (r * 365 + d) * 4);
    });
    ctx.putImageData(img, 0, 0);
  }, [L]);
  const i = dayIndex(YEARS[at.year], at.day);
  const move = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    setAt({ day: Math.max(0, Math.min(364, Math.floor(((e.clientX - b.left) / b.width) * 365))), year: Math.max(0, Math.min(10, Math.floor(((e.clientY - b.top) / b.height) * 11))) });
  };
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  return (
    <div>
      <Choice label="What to show" value={layer} onChange={setLayer} options={Object.entries(LAYERS).map(([id, l]) => [id, l.name])} />
      <div className="mt-6 grid grid-cols-[2.75rem_1fr]">
        <div className="flex h-80 flex-col justify-around text-sm tabular-nums" aria-hidden="true">{YEARS.map((y) => <span key={y}>{y}</span>)}</div>
        <div
          role="slider" tabIndex={0} aria-label="Day in the archive" aria-valuemin={0} aria-valuemax={data.rain.length - 1} aria-valuenow={i}
          aria-valuetext={`${showDate(dateOf(i))}, ${L.text(i)}`}
          className="relative h-80 cursor-crosshair touch-pan-y focus-visible:outline-white"
          onPointerMove={move} onPointerDown={move}
          onKeyDown={(e) => {
            if (!keys[e.key]) return;
            e.preventDefault();
            const [dx, dy] = keys[e.key];
            setAt((o) => ({ day: Math.max(0, Math.min(364, o.day + dx * (e.shiftKey ? 30 : 1))), year: Math.max(0, Math.min(10, o.year + dy)) }));
          }}
        >
          <canvas ref={canvas} width="365" height="11" className="h-full w-full rounded-xl [image-rendering:pixelated]" />
          <span className="pointer-events-none absolute w-2.5 -translate-x-1/2 rounded-md border-2 border-white" style={{ left: `${((at.day + 0.5) / 365) * 100}%`, top: `${(at.year / 11) * 100}%`, height: `${100 / 11}%` }} />
        </div>
        <span />
        <div className="mt-2 flex justify-between text-sm" aria-hidden="true">{['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Dec'].map((m) => <span key={m}>{m}</span>)}</div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p className="text-lg"><strong>{showDate(dateOf(i))}:</strong> {L.text(i)}</p>
        <p className="flex items-center gap-2 text-sm">{L.ends[0]}<span className="h-3 w-28 rounded-full" style={{ background: `linear-gradient(90deg, rgb(36 31 74), rgb(${L.color.join(' ')}))` }} />{L.ends[1]}</p>
      </div>
      <p className="mt-3 text-sm text-white/75">Weather data by Open-Meteo.com, ERA5 (Copernicus), CC BY 4.0. 31 December of leap years is not shown.</p>
    </div>
  );
};

/* 5. The year as a circle */
const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const Circle = () => {
  const [day, setDay] = useState(350);
  const angle = (2 * Math.PI * day) / 365.25;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const R = 104;
  const point = (d, r = R) => [150 + r * Math.sin((2 * Math.PI * d) / 365.25), 150 - r * Math.cos((2 * Math.PI * d) / 365.25)];
  const [x, y] = point(day);
  const [x1, y1] = point(1);
  const apart = Math.hypot(x - x1, y - y1) / (2 * R);
  return (
    <div>
      <div className="grid items-center gap-8 md:grid-cols-2 [&>*]:min-w-0">
        <div>
          <h4 className="h3">As a number</h4>
          <Plot height={90} className="mt-3" label={`Day ${day} on a line from 1 to 365`}>
            {(w) => {
              const X = (d) => 12 + ((d - 1) / 364) * (w - 24);
              return (<><path d={`M12 40H${w - 12}`} stroke="#fff" opacity="0.3" strokeWidth="6" strokeLinecap="round" /><path d={`M${X(1)} 40H${X(day)}`} stroke={CORAL} strokeWidth="6" /><circle cx={X(1)} cy="40" r="9" fill="#fff" /><circle cx={X(day)} cy="40" r="12" fill={CORAL} /><text x="4" y="76" fill="#fff" fontSize="14">1 January</text></>);
            }}
          </Plot>
          <p>Distance to 1 January: <strong>{pct((day - 1) / 364)}</strong> of the longest possible</p>
          <h4 className="h3 mt-8">On a circle</h4>
          <p className="mt-2">Distance to 1 January: <strong>{pct(apart)}</strong> of the longest possible</p>
          <p className="mt-1 tabular-nums">season_sin = {sin.toFixed(2)}, season_cos = {cos.toFixed(2)}</p>
        </div>
        <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-80" role="img" aria-label={`Day ${day} on a circle`}>
          <circle cx="150" cy="150" r={R} fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="6" />
          {NAMES.map((m, i) => { const [a, b] = point(i * 30.4 + 15, 133); return <text key={m} x={a} y={b + 5} textAnchor="middle" fill="#fff" fontSize="14">{m}</text>; })}
          <path d={`M${x1} ${y1}L${x} ${y}`} stroke={SKY} strokeWidth="6" strokeLinecap="round" />
          <circle cx={x1} cy={y1} r="9" fill="#fff" /><circle cx={x} cy={y} r="13" fill={SKY} />
        </svg>
      </div>
      <div className="mt-6"><Slider label="Day of the year" min="1" max="365" value={day} shown={showDate(new Date(Date.UTC(2025, 0, day))).replace(' 2025', '')} onChange={(e) => setDay(+e.target.value)} /></div>
    </div>
  );
};

/* 6. Two ways to split 132 days */
const N = 132;
const byTime = Array.from({ length: N }, (_, i) => (i < 84 ? 0 : i < 108 ? 1 : 2));
const shuffled = (() => {
  let a = 11;
  const rand = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  return byTime.map((v) => [rand(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
})();
const SETS = [['Training', SKY], ['Validation', SUN], ['Test', CORAL]];
export const Split = () => {
  const [kind, setKind] = useState('random');
  const cells = kind === 'time' ? byTime : shuffled;
  const tests = cells.flatMap((v, i) => (v === 2 ? [i] : []));
  const near = tests.filter((i) => cells[i - 1] === 0 || cells[i + 1] === 0).length;
  return (
    <div>
      <Choice label="Kind of split" value={kind} onChange={setKind} options={[['random', 'At random'], ['time', 'By time']]} />
      <div className="mt-6 grid grid-cols-12 gap-1.5 sm:grid-cols-[repeat(22,minmax(0,1fr))]" role="img" aria-label={`132 days in order, split ${kind === 'time' ? 'by time' : 'at random'}`}>
        {cells.map((v, i) => <span key={i} className="aspect-square rounded-md transition-colors duration-500" style={{ background: SETS[v][1], transitionDelay: `${i * 4}ms` }} />)}
      </div>
      <div className="mt-5"><Key items={SETS.map(([t, c]) => [c, t])} /></div>
      <p className="mt-4 text-lg" aria-live="polite">
        <strong>{near} of {tests.length} test days</strong> have a training day right next to them. {kind === 'time' ? 'The model must truly forecast.' : 'Neighbouring days are alike, so the exam gives hints.'}
      </p>
    </div>
  );
};

/* 7. Gradient descent on a loss with one weight */
const BEST = 1.4;
const lossAt = (v) => 0.16 + 0.32 * (v - BEST) ** 2;
export const Descent = () => {
  const [rate, setRate] = useState(0.5);
  const [path, setPath] = useState([-1.6]);
  const [run, setRun] = useState(false);
  const now = path.at(-1);
  const lost = Math.abs(now - BEST) > 6;
  const there = Math.abs(now - BEST) < 0.02;
  const playing = run && !lost && !there && path.length < 60;
  const next = (old) => [...old, old.at(-1) - rate * 0.64 * (old.at(-1) - BEST)];
  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => setPath(next), prefersReducedMotion() ? 0 : 260);
    return () => clearTimeout(t);
  });
  const restart = () => { setPath([-1.6]); setRun(false); };
  const state = lost ? 'Out of the valley: the steps are too large.' : there ? `At the bottom after ${path.length - 1} steps.` : path.length >= 60 ? 'Still not there after 59 steps: the steps are too small.' : `Step ${path.length - 1}, loss ${lossAt(now).toFixed(3)}`;
  return (
    <div>
      <Plot height={300} label={`Loss curve. ${state}`}>
        {(w) => {
          const X = (v) => ((v + 2.6) / 8) * w;
          const Y = (v) => 270 - Math.min(5, v) * 74;
          const curve = Array.from({ length: 81 }, (_, i) => -2.6 + i * 0.1).map((v) => [X(v), Y(lossAt(v))]).filter((p) => p[1] > -20);
          const seen = path.filter((v) => Math.abs(v - BEST) < 3.9);
          return (
            <>
              <path d={line(curve)} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="8" strokeLinecap="round" />
              <path d={line(seen.map((v) => [X(v), Y(lossAt(v))]))} fill="none" stroke={SUN} strokeWidth="2.5" />
              {seen.map((v, i) => <circle key={i} cx={X(v)} cy={Y(lossAt(v))} r={i === seen.length - 1 ? 13 : 5} fill={SUN} />)}
              <text x={X(BEST)} y="294" textAnchor="middle" fill="#fff" fontSize="14">Lowest loss</text>
            </>
          );
        }}
      </Plot>
      <p className="mt-3 text-lg font-semibold" aria-live="polite">{state}</p>
      <div className="mt-4"><Slider label="Learning rate" min="0.05" max="3.6" step="0.05" value={rate} shown={rate.toFixed(2)} onChange={(e) => { setRate(+e.target.value); restart(); }} /></div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Act onClick={() => setPath(next)} disabled={playing || lost || there}>One step</Act>
        <Act onClick={() => setRun(!playing)} disabled={lost || there || path.length >= 60}>{playing ? 'Pause' : 'Run'}</Act>
        <Act onClick={restart}><RotateCcw size={18} /> Start again</Act>
      </div>
      <p className="mt-4 text-sm text-white/75">A simplified picture with one weight. Try 0.1, then 1.5, then 3.4.</p>
    </div>
  );
};
