import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export const input = 'mt-1 block min-h-11 w-full rounded-xl border border-edge bg-white px-3 py-2 font-normal';
export const small = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:cursor-default disabled:opacity-45';
export const plain = `${small} bg-surface enabled:hover:bg-line`;
export const dark = `${small} bg-ink text-white enabled:hover:bg-cobalt`;
export const danger = `${small} border-2 border-coral enabled:hover:bg-coral`;

export const Title = ({ children, about, actions }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="h2">{children}</h1>
      {about && <p className="mt-2 max-w-2xl text-muted">{about}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

/** What to show while data loads, or when it could not. */
export const Waiting = ({ error, retry }) =>
  error ? (
    <div role="alert" className="rounded-2xl bg-coral p-5">
      <p className="font-semibold">{error}</p>
      {retry && <button type="button" className="link" onClick={retry}>Try again</button>}
    </div>
  ) : <p role="status" className="py-10 text-muted">Loading</p>;

export const Tag = ({ children, className = 'bg-line' }) => (
  <span className={`inline-block whitespace-nowrap rounded-lg px-2 py-0.5 text-sm font-semibold ${className}`}>{children}</span>
);

export const Dialog = ({ title, onClose, children }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="max-h-[calc(100dvh-2rem)] w-[min(38rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-3xl bg-paper p-6 text-ink md:p-8"
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <h2 className="h3 text-2xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-surface"><X /></button>
      </div>
      {children}
    </dialog>
  );
};

const dayName = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const nameOf = (day) => dayName.format(new Date(`${day}T00:00:00Z`));

/** Thirty days of one measure. Hover, touch or use the arrow keys to read a day. */
export const DayChart = ({ title, days, field, unit }) => {
  const [at, setAt] = useState(null);
  const values = days.map((d) => Number(d[field]));
  const top = Math.max(...values, 1);
  const total = values.reduce((a, b) => a + b, 0);
  const shown = at === null ? null : days[at];
  const move = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setAt((i) => Math.min(days.length - 1, Math.max(0, (i ?? days.length) + step)));
  };
  return (
    <figure className="rounded-3xl bg-surface p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted" aria-live="polite">
          {shown ? <><strong className="text-ink">{values[at]}</strong> on {nameOf(shown.day)}</> : `${top === 1 && !total ? 0 : top} at most in a day`}
        </span>
      </figcaption>
      <div
        role="img"
        tabIndex={0}
        aria-label={`${title}, last 30 days. ${total} ${unit} in total.`}
        onKeyDown={move}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        className="mt-4 flex h-28 items-stretch border-b border-edge"
      >
        {days.map((d, i) => (
          <span key={d.day} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} className="flex min-w-0 flex-1 items-end px-px">
            <span
              className={`block w-full rounded-t ${at === i ? 'bg-ink' : 'bg-cobalt'}`}
              style={{ height: values[i] ? `max(3px, ${(values[i] / top) * 100}%)` : 0 }}
            />
          </span>
        ))}
      </div>
      <p className="mt-2 flex justify-between text-sm text-muted" aria-hidden="true"><span>{nameOf(days[0].day)}</span><span>Today</span></p>
    </figure>
  );
};

/** A ranked list of counts with bars. */
export const Bars = ({ rows, empty }) => {
  const top = Math.max(...rows.map((r) => r.value), 1);
  if (!rows.length) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <p className="flex justify-between gap-4"><span className="min-w-0 truncate">{r.label}</span><span className="font-semibold tabular-nums">{r.value}</span></p>
          <span className="mt-1 block h-2" aria-hidden="true"><span className="block h-full rounded-r bg-cobalt" style={{ width: `${(r.value / top) * 100}%` }} /></span>
        </li>
      ))}
    </ul>
  );
};
