import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import data from '../../data/lifecycle/rain.json';
import { CORAL, line, MINT, SKY, SUN } from '../../lib/plot';
import { Act, Key, Plot, Slider } from './Plot';

const pct = (v) => `${Math.round(v * 100)}%`;

/* 8. Tree depth: real training and validation scores */
const verdict = (d) => (d <= 2 ? 'Too simple: it misses part of the pattern.' : d <= 5 ? 'A good balance: both scores are high and close together.' : d <= 8 ? 'It has begun to learn single days by heart.' : 'It has memorised the training days, noise included.');
export const Depth = () => {
  const [depth, setDepth] = useState(4);
  const [, seen, fresh] = data.curve[depth - 1];
  return (
    <div>
      <Key items={[[SKY, 'Training days'], [CORAL, 'Validation days']]} />
      <Plot height={280} className="mt-5" label={`Depth ${depth}: training ${seen}, validation ${fresh}`}>
        {(w) => {
          const X = (d) => 46 + ((d - 1) / 14) * (w - 70);
          const Y = (v) => 250 - ((v - 0.6) / 0.4) * 230;
          return (
            <>
              {[0.6, 0.8, 1].map((v) => <g key={v}><path d={`M46 ${Y(v)}H${w}`} stroke="#fff" opacity="0.18" /><text x="38" y={Y(v) + 5} textAnchor="end" fill="#fff" fontSize="14">{v.toFixed(1)}</text></g>)}
              <path d={`M${X(depth)} 14V256`} stroke="#fff" strokeWidth="2" />
              {[[1, SKY], [2, CORAL]].map(([k, c]) => (
                <g key={k}><path d={line(data.curve.map((r) => [X(r[0]), Y(r[k])]))} fill="none" stroke={c} strokeWidth="3" /><circle cx={X(depth)} cy={Y(data.curve[depth - 1][k])} r="8" fill={c} stroke="var(--color-ink)" strokeWidth="2" /></g>
              ))}
              {[1, 5, 10, 15].map((d) => <text key={d} x={X(d)} y="276" textAnchor="middle" fill="#fff" fontSize="14">{d}</text>)}
            </>
          );
        }}
      </Plot>
      <div className="mt-4"><Slider label="Depth of the tree" min="1" max="15" value={depth} onChange={(e) => setDepth(+e.target.value)} /></div>
      <p className="mt-3 text-lg" aria-live="polite">Up to {(2 ** depth).toLocaleString('en-IN')} groups. ROC AUC: training <strong>{seen.toFixed(2)}</strong>, validation <strong>{fresh.toFixed(2)}</strong>. {verdict(depth)}</p>
    </div>
  );
};

/* 9. Threshold on the real forecasts for the test years */
const { p: P, y: Y01 } = data.test;
const BINS = 25;
const piles = [1, 0].map((y) => Array.from({ length: BINS }, (_, b) => P.filter((v, i) => Y01[i] === y && Math.min(BINS - 1, Math.floor((v / 1000) * BINS)) === b).length));
const TOP = Math.max(...piles[0]);
export const Threshold = () => {
  const [cut, setCut] = useState(50);
  const [missCost, setMissCost] = useState(4);
  const n = { tp: 0, fn: 0, fp: 0, tn: 0 };
  P.forEach((v, i) => { n[v >= cut * 10 ? (Y01[i] ? 'tp' : 'fp') : (Y01[i] ? 'fn' : 'tn')] += 1; });
  const share = (a, b) => (a + b ? pct(a / (a + b)) : 'none');
  return (
    <div>
      <Key items={[[SKY, 'It rained the next day'], [CORAL, 'It stayed dry']]} />
      <Plot height={250} className="mt-5" label={`Forecasts for 730 days, cut at ${cut}%`}>
        {(w) => {
          const X = (v) => (v / 100) * w;
          const bw = w / BINS - 2;
          const S = (c) => (Math.min(c, TOP * 1.6) / (TOP * 1.6)) * 112;
          return (
            <>
              <rect x={X(cut)} y="0" width={Math.max(0, w - X(cut))} height="226" rx="12" fill="#fff" opacity="0.1" />
              {piles[0].map((c, b) => <rect key={b} x={b * (w / BINS) + 1} y={106 - S(c)} width={bw} height={S(c)} rx="3" fill={SKY} opacity={(b + 0.5) * (100 / BINS) >= cut ? 1 : 0.45} />)}
              {piles[1].map((c, b) => <rect key={b} x={b * (w / BINS) + 1} y="110" width={bw} height={S(c)} rx="3" fill={CORAL} opacity={(b + 0.5) * (100 / BINS) >= cut ? 1 : 0.45} />)}
              <path d={`M${X(cut)} 0V226`} stroke="#fff" strokeWidth="3" />
              <text x={cut > 60 ? X(cut) - 10 : X(cut) + 10} y="18" textAnchor={cut > 60 ? 'end' : 'start'} fill="#fff" fontSize="15" fontWeight="650">{cut > 60 ? 'no warning ←' : 'warning →'}</text>
              {[0, 50, 100].map((v, i) => <text key={v} x={X(v)} y="246" textAnchor={['start', 'middle', 'end'][i]} fill="#fff" fontSize="14">{v}%</text>)}
            </>
          );
        }}
      </Plot>
      <p className="text-sm text-white/75">Forecast chance of rain. The tallest dry column ({Math.max(...piles[1])} days) is cut off to keep the others readable.</p>
      <div className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
        <div>
          <Slider label="Warn from a chance of" min="1" max="99" value={cut} shown={`${cut}%`} onChange={(e) => setCut(+e.target.value)} />
          <div className="mt-2"><Slider label="Missed rain costs, compared with a false alarm" min="1" max="10" value={missCost} shown={`${missCost} times`} onChange={(e) => setMissCost(+e.target.value)} /></div>
          <Act onClick={() => setCut(Math.round(100 / (1 + missCost)))}>Use the calculated {Math.round(100 / (1 + missCost))}%</Act>
        </div>
        <div aria-live="polite">
          <div className="grid grid-cols-2 gap-1.5 text-ink">
            {[['Caught rain', n.tp, SKY], ['Missed rain', n.fn, SUN], ['False alarms', n.fp, SUN], ['Quiet dry days', n.tn, SKY]].map(([t, v, c]) => (
              <div key={t} className="rounded-2xl px-4 py-3" style={{ background: c }}><span className="block font-display text-3xl font-bold tabular-nums">{v}</span>{t}</div>
            ))}
          </div>
          <p className="mt-4 text-lg">Precision <strong>{share(n.tp, n.fp)}</strong>, recall <strong>{share(n.tp, n.fn)}</strong>, total cost <strong>{n.fn * missCost + n.fp}</strong></p>
        </div>
      </div>
    </div>
  );
};

/* 10. The trained model, running in the browser */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const usual = (name, m) => data.months[name][m];
const chance = ({ month: m, rain, cloud, humidity, pressure }) => {
  const x = { rain, cloud, humidity, pressure };
  for (const { n } of data.model.f) x[n] ??= usual(n, m);
  x.rain_3d = rain + usual('rest3', m);
  // Rain amounts go through log(1 + x), exactly as in the Python pipeline.
  const z = data.model.f.reduce((sum, f) => sum + f.w * (((f.n.startsWith('rain') ? Math.log1p(x[f.n]) : x[f.n]) - f.m) / f.s), data.model.bias);
  return 1 / (1 + Math.exp(-z));
};
const typical = (month) => ({ month, rain: Math.round(usual('rain', month)), cloud: Math.round(usual('cloud', month)), humidity: Math.round(usual('humidity', month)), pressure: Math.round(usual('pressure', month)) });
export const Live = () => {
  const [day, setDay] = useState(() => typical(4));
  const p = chance(day);
  const set = (key) => (e) => setDay((d) => ({ ...d, [key]: +e.target.value }));
  return (
    <div className="grid items-center gap-x-12 gap-y-8 md:grid-cols-[1.2fr_1fr]">
      <div>
        <Slider label="Month" min="0" max="11" value={day.month} shown={MONTHS[day.month]} onChange={(e) => setDay(typical(+e.target.value))} />
        <Slider label="Cloud cover today" min="0" max="100" value={day.cloud} shown={`${day.cloud}%`} onChange={set('cloud')} />
        <Slider label="Rain today" min="0" max="60" value={day.rain} shown={`${day.rain} mm`} onChange={set('rain')} />
        <Slider label="Humidity today" min="45" max="99" value={day.humidity} shown={`${day.humidity}%`} onChange={set('humidity')} />
        <Slider label="Air pressure today" min="913" max="932" value={day.pressure} shown={`${day.pressure} hPa`} onChange={set('pressure')} />
      </div>
      <div className="text-center" aria-live="polite">
        <svg viewBox="0 0 240 240" className="mx-auto w-full max-w-64" aria-hidden="true">
          <circle cx="120" cy="120" r="98" fill="none" stroke="#fff" strokeOpacity="0.15" strokeWidth="26" />
          <circle cx="120" cy="120" r="98" fill="none" stroke={p >= 0.2 ? SKY : MINT} strokeWidth="26" strokeLinecap="round" pathLength="100" strokeDasharray={`${p * 100} 100`} transform="rotate(-90 120 120)" />
          <text x="120" y="138" textAnchor="middle" fill="#fff" fontSize="56" fontWeight="700" fontFamily="var(--font-display)">{pct(p)}</text>
        </svg>
        <p className="mt-3 text-lg"><strong>{p >= 0.2 ? 'Cover the crop.' : 'Leave it open.'}</strong> Chance of rain tomorrow: {pct(p)}</p>
      </div>
      <p className="text-sm text-white/75 md:col-span-2">All other inputs stay at their usual value for the month. This is a teaching model and not a weather forecast.</p>
    </div>
  );
};

/* 11. Drift: shift the humidity sensor and compute the PSI */
const { ref: REF, now: NOW } = data.humHist;
const total = (h) => h.reduce((a, b) => a + b, 0);
const EDGES = (() => {
  const edges = [];
  let sum = 0;
  REF.forEach((c, v) => { sum += c; while (edges.length < 9 && sum >= (total(REF) * (edges.length + 1)) / 10) edges.push(v); });
  return [...new Set(edges)];
})();
const shares = (h) => {
  const out = Array(EDGES.length + 1).fill(0);
  h.forEach((c, v) => { const b = EDGES.findIndex((e) => v <= e); out[b < 0 ? EDGES.length : b] += c / total(h); });
  return out.map((s) => Math.max(s, 1e-4));
};
const psi = (h) => { const a = shares(REF); return shares(h).reduce((s, b, i) => s + (b - a[i]) * Math.log(b / a[i]), 0); };
const moved = (h, by) => { const out = Array(101).fill(0); h.forEach((c, v) => { out[Math.max(0, Math.min(100, v + by))] += c; }); return out; };
export const Drift = () => {
  const [by, setBy] = useState(0);
  const now = moved(NOW, by);
  const score = psi(now);
  const [color, words] = score < 0.1 ? [MINT, 'Little change'] : score < 0.25 ? [SUN, 'Take a look'] : [CORAL, 'Large change, find the reason'];
  const wide = (h) => Array.from({ length: 24 }, (_, i) => h.slice(30 + i * 3, 33 + i * 3).reduce((a, b) => a + b, 0) / total(h));
  return (
    <div>
      <Key items={[['rgb(255 255 255 / 0.4)', 'History, 2015 to 2023'], [SKY, 'Now, 2024 and 2025']]} />
      <Plot height={230} className="mt-5" label={`Humidity then and now, shifted by ${by}`}>
        {(w) => {
          const X = (i) => (i / 24) * w;
          const H = (v) => (v / 0.17) * 195;
          return (
            <>
              {wide(REF).map((v, i) => <rect key={i} x={X(i) + 1} y={204 - H(v)} width={w / 24 - 2} height={H(v)} rx="4" fill="#fff" opacity="0.35" />)}
              <path d={line(wide(now).flatMap((v, i) => [[X(i) + 1, 204 - H(v)], [X(i + 1) - 1, 204 - H(v)]]))} fill="none" stroke={SKY} strokeWidth="3" strokeLinejoin="round" />
              {[30, 65, 100].map((v, i) => <text key={v} x={((v - 30) / 72) * w} y="226" textAnchor={['start', 'middle', 'end'][i]} fill="#fff" fontSize="14">{v}%</text>)}
            </>
          );
        }}
      </Plot>
      <div className="mt-5"><Slider label="Sensor error, in points of humidity" min="-20" max="12" value={by} shown={by > 0 ? `+${by}` : String(by).replace('-', '−')} onChange={(e) => setBy(+e.target.value)} /></div>
      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-lg" aria-live="polite">
        <strong className="rounded-2xl px-4 py-2 text-ink" style={{ background: color }}>PSI {score.toFixed(2)}</strong>{words}
      </p>
    </div>
  );
};

/* 12. Replay: frozen model against yearly retraining */
export const Replay = () => {
  const [n, setN] = useState(1);
  const rows = data.replay.slice(0, n);
  const [year, frozen, fresh] = rows.at(-1);
  const mean = (k) => (rows.reduce((s, r) => s + r[k], 0) / n).toFixed(4);
  return (
    <div>
      <Key items={[[CORAL, 'Never retrained since 2017'], [SKY, 'Retrained every January']]} />
      <Plot height={270} className="mt-5" label={`Brier score up to ${year}`}>
        {(w) => {
          const X = (i) => 50 + (i / 7) * (w - 74);
          const Y = (v) => 236 - (v / 0.18) * 220;
          return (
            <>
              {[0, 0.05, 0.1, 0.15].map((v) => <g key={v}><path d={`M50 ${Y(v)}H${w}`} stroke="#fff" opacity="0.18" /><text x="42" y={Y(v) + 5} textAnchor="end" fill="#fff" fontSize="14">{v.toFixed(2)}</text></g>)}
              {[[1, CORAL, 9], [2, SKY, 5]].map(([k, c, r]) => (
                <g key={k}><path d={line(rows.map((row, i) => [X(i), Y(row[k])]))} fill="none" stroke={c} strokeWidth={r === 9 ? 6 : 2.5} />{rows.map((row, i) => <circle key={i} cx={X(i)} cy={Y(row[k])} r={r} fill={c} />)}</g>
              ))}
              {data.replay.map(([yr], i) => (w > 460 || i % 2 === 0) && <text key={yr} x={X(i)} y="262" textAnchor="middle" fill="#fff" fontSize="14">{yr}</text>)}
            </>
          );
        }}
      </Plot>
      <p className="mt-3 text-lg" aria-live="polite">{year}: untouched {frozen.toFixed(4)}, retrained {fresh.toFixed(4)}. Average so far: <strong>{mean(1)}</strong> against <strong>{mean(2)}</strong>. Lower is better.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Act onClick={() => setN(n + 1)} disabled={n === 8}>Play the next year</Act>
        <Act onClick={() => setN(1)}><RotateCcw size={18} /> Start again</Act>
      </div>
    </div>
  );
};
