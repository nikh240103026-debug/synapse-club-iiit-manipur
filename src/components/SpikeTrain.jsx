import { seasonOf, dayUTC, formatDay, isPast, nextSession } from '../lib/schedule';
import { useMedia } from '../lib/useMedia';

const DAY = 86400000;
const H = 150;
const BASE = 100;
const MIN_SPAN = 14 * DAY; // keeps a short season from stretching across the whole strip

// The strip always fits its container. Phones get a narrower drawing with slimmer spikes.
const WIDE = { width: 1000, pad: 34, spike: 1 };
const NARROW = { width: 400, pad: 30, spike: 0.48 };

const scaleFor = (season, { width, pad }) => {
  const first = dayUTC(season[0].date);
  const span = Math.max(dayUTC(season.at(-1).date) - first, MIN_SPAN);
  return (s) => pad + ((dayUTC(s.date) - first) / span) * (width - pad * 2);
};

/** Resting membrane potential, with one action potential per session. */
const trace = (season, xOf, { width, spike: k }) => {
  let d = `M0 ${BASE}`;
  for (const s of season) {
    const x = xOf(s);
    d += ` L${x - 9 * k} ${BASE} Q${x - 4 * k} ${BASE - 4} ${x - 2.5 * k} ${BASE - 34} L${x} 18 L${x + 3 * k} ${BASE + 6} Q${x + 5 * k} ${BASE + 20} ${x + 9 * k} ${BASE + 6} T${x + 15 * k} ${BASE}`;
  }
  return `${d} L${width} ${BASE}`;
};

/** The selected session's season as a spike recording: every spike is a session. */
const SpikeTrain = ({ selected, onSelect, accent = 'fill-coral' }) => {
  const narrow = useMedia('(max-width: 679px)');
  const shape = narrow ? NARROW : WIDE;
  const next = nextSession();
  const season = seasonOf(selected);
  const xOf = scaleFor(season, shape);

  // Spikes sit close together on phones, so a tap anywhere picks the nearest one.
  const pickNearest = (e) => {
    if (e.target.closest('button')) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * shape.width;
    onSelect(season.reduce((a, b) => (Math.abs(xOf(b) - x) < Math.abs(xOf(a) - x) ? b : a)).id);
  };

  return (
    <div className="relative cursor-pointer pb-11" onClick={pickNearest}>
      <svg viewBox={`0 0 ${shape.width} ${H}`} className="block w-full" aria-hidden="true">
        <path d={trace(season, xOf, shape)} fill="none" stroke="currentColor" strokeWidth={narrow ? 2 : 2.5} strokeLinejoin="round" />
        {season.map((s) => (
          <circle
            key={s.id}
            cx={xOf(s)}
            cy="18"
            r={(s.id === selected ? 9 : 5) * (narrow ? 0.85 : 1)}
            className={s.id === selected || s === next ? accent : 'fill-current'}
            stroke="currentColor"
            strokeWidth={s.id === selected ? 2 : 0}
          />
        ))}
      </svg>
      {season.map((s, i) => {
        // Consecutive days would overlap, so every second close label drops a line.
        const tight = i > 0 && dayUTC(s.date) - dayUTC(season[i - 1].date) <= DAY;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s.id)}
            aria-pressed={s.id === selected}
            aria-label={`${formatDay(s.date)}: ${s.title}${isPast(s) ? ', completed' : ''}`}
            className="absolute inset-y-0 w-[3.1%] -translate-x-1/2 rounded-full"
            style={{ left: `${(xOf(s) / shape.width) * 100}%` }}
          >
            {(!narrow || s.id === selected) && (
              <span
                className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-sm ${tight && !narrow ? 'bottom-0' : 'bottom-5'} ${
                  s.id === selected ? 'font-bold' : ''
                }`}
              >
                {formatDay(s.date)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default SpikeTrain;
