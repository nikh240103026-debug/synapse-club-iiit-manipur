import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useMedia } from '../../lib/useMedia';
import { useDone } from '../../lib/useDone';
import { PHASES, STAGES } from '../../lib/lifecycle';
import StageArt from './StageArt';

/* All sizes in px. The page is laid out by CSS; these numbers let the wires meet the labels. */
const NAME_Y = 52; // from the top of the node down to the stage name
const STEP_Y = 66; // from the axon down to the first step
const STEP_H = 44;
const CELL = STEP_Y + 6 * STEP_H + 78;
const HEAD = 66; // phase name
const PAD = 12;
const nodeX = (cols) => (cols === 1 ? 52 : 94);
const GAP = 12;
const BOX = 304;

/** Position of every stage. The path runs left to right, then right to left, like a folded axon. */
const layout = (cols, width) => {
  const rows = 3 / cols; // rows of stages inside one phase
  const cellW = width / cols;
  const phaseH = HEAD + PAD + rows * CELL - 14;
  const at = STAGES.map((s, i) => {
    const row = Math.floor(i / cols);
    const phase = Math.floor(i / 3);
    const inRow = i % cols;
    const col = row % 2 ? cols - 1 - inRow : inRow;
    return { x: col * cellW + nodeX(cols), y: phase * (phaseH + GAP) + HEAD + PAD + (row - phase * rows) * CELL + 34, col, row };
  });
  return { at, cellW, phaseH, height: PHASES.length * phaseH + (PHASES.length - 1) * GAP };
};

const axon = (cols, width, at) => {
  if (cols === 1) return `M${at[0].x} ${at[0].y} V${at.at(-1).y}`;
  const r = 34;
  let d = `M${at[0].x} ${at[0].y}`;
  for (let i = cols; i < at.length; i += cols) {
    const right = at[i].col === cols - 1;
    const [y1, y2] = [at[i - 1].y, at[i].y];
    const x = right ? width - 30 : 42;
    const s = right ? 1 : -1;
    d += ` H${x - s * r} Q${x} ${y1} ${x} ${y1 + r} V${y2 - r} Q${x} ${y2} ${x - s * r} ${y2}`;
  }
  return `${d} H${at.at(-1).x}`;
};

const LifecycleFlow = () => {
  const wide = useMedia('(min-width: 80rem)');
  const cols = wide ? 3 : 1;
  const root = useRef(null);
  const [width, setWidth] = useState(wide ? 1300 : 360);
  const [open, setOpen] = useState(null); // { stage, step, x, y }
  const closing = useRef(0);
  const opening = useRef(0);
  const touch = useRef(null); // { opened } while a finger is down
  const [done] = useDone('mldlc-done');

  useLayoutEffect(() => {
    const el = root.current;
    const measure = () => { setWidth(el.clientWidth); setOpen(null); };
    let last = el.clientWidth;
    setWidth(last);
    const watch = new ResizeObserver(() => { if (el.clientWidth !== last) { last = el.clientWidth; measure(); } });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(null);
    const onDown = (e) => !e.target.closest('.lc-node, .lc-box') && setOpen(null);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      clearTimeout(closing.current);
      clearTimeout(opening.current);
    };
  }, []);

  const { at, cellW, phaseH, height } = layout(cols, width);

  const show = (el, stage, step) => {
    clearTimeout(closing.current);
    clearTimeout(opening.current);
    const field = root.current.getBoundingClientRect();
    const target = el.querySelector('.lc-name').getBoundingClientRect();
    const left = target.left - field.left;
    const right = target.right - field.left;
    const top = target.top - field.top;
    // In three columns the box covers a neighbour, so that the steps of this stage stay readable.
    const { x: node, col } = at[STAGES.indexOf(stage)];
    const beside = cols === 1 ? right + 14 : col < 2 ? node + 292 : node - 48 - BOX;
    const fits = beside + BOX <= field.width;
    // Beside the label when there is room, otherwise below it.
    const x = fits ? beside : Math.max(0, Math.min(left, field.width - BOX));
    const y = fits ? top + target.height / 2 - BOX / 2 : top + target.height + 6;
    setOpen({ stage, step, x, y: Math.max(8, Math.min(y, field.height - BOX - 8)) });
  };
  const hideSoon = () => {
    clearTimeout(closing.current);
    clearTimeout(opening.current);
    closing.current = setTimeout(() => setOpen(null), 220);
  };
  /** While a box is open, wait a moment before changing it: the pointer may only be passing over on its way to the box. */
  const point = (el, stage, step) => {
    if (!open) return show(el, stage, step);
    clearTimeout(closing.current);
    clearTimeout(opening.current);
    if (!isOpen(stage, step)) opening.current = setTimeout(() => show(el, stage, step), 160);
    return undefined;
  };
  const isOpen = (stage, step) => open?.stage === stage && open.step === step;

  /** Mouse: hover shows the box, click opens the notes. Touch: the first tap shows the box, the second opens the notes. */
  const events = (stage, step) => ({
    'data-on': isOpen(stage, step),
    'aria-describedby': isOpen(stage, step) ? 'lc-box' : undefined,
    onPointerEnter: (e) => e.pointerType === 'mouse' && point(e.currentTarget, stage, step),
    onPointerLeave: (e) => e.pointerType === 'mouse' && hideSoon(),
    onPointerDown: (e) => { touch.current = e.pointerType === 'mouse' ? null : { opened: isOpen(stage, step) }; },
    onFocus: (e) => show(e.currentTarget, stage, step),
    onBlur: hideSoon,
    onClick: (e) => {
      if (touch.current && !touch.current.opened) {
        e.preventDefault();
        show(e.currentTarget, stage, step);
      }
      touch.current = null;
    },
  });

  const item = open && (open.step ?? open.stage);

  return (
    <div ref={root} className="relative" style={{ height }}>
      {PHASES.map((p, i) => (
        <div key={p.id} className="absolute inset-x-0 rounded-[2rem]" style={{ background: p.color, top: i * (phaseH + GAP), height: phaseH }}>
          <p className="h3 pr-6 pt-7 text-2xl" style={{ paddingLeft: nodeX(cols) + 30 }}>{p.name}</p>
        </div>
      ))}

      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        {cols > 1 && <path className="lc-return" d={`M${at.at(-1).x} ${at.at(-1).y} H46 Q16 ${at.at(-1).y} 16 ${at.at(-1).y - 30} V${at[0].y + 30} Q16 ${at[0].y} 46 ${at[0].y} H${at[0].x}`} />}
        {STAGES.map((s, i) => s.steps.map((step, k) => {
          const { x, y } = at[i];
          const to = y + STEP_Y + k * STEP_H + STEP_H / 2;
          return <path key={step.id} className="lc-branch" data-on={isOpen(s, step)} d={`M${x} ${y + 20} V${to - 20} Q${x} ${to} ${x + 26} ${to}`} />;
        }))}
        <path className="lc-axon" d={axon(cols, width, at)} />
        <path className="lc-spark" pathLength="1" d={axon(cols, width, at)} />
      </svg>

      <ol>
        {STAGES.map((s, i) => (
          <li key={s.id} className="absolute" style={{ left: at[i].x - 34, top: at[i].y - 34, width: cellW - (cols === 1 ? 24 : 70) }}>
            <Link to={s.to} className="lc-node relative block" {...events(s)}>
              <span className="lc-soma flex h-[68px] w-[68px] items-center justify-center rounded-full bg-ink font-display text-2xl font-bold text-white">
                {done.includes(s.id) ? <Check size={30} strokeWidth={3} aria-label="Finished, stage" /> : <span className="sr-only">Stage </span>}
                {done.includes(s.id) ? <span className="sr-only">{i + 1}</span> : i + 1}
              </span>
              <span className="lc-name absolute left-[62px] font-display text-[1.7rem] font-bold leading-none tracking-tight" style={{ top: NAME_Y }}>{s.name}</span>
            </Link>
            <ol className="absolute left-[60px] right-0" style={{ top: 34 + STEP_Y }}>
              {s.steps.map((step) => (
                <li key={step.id}>
                  <Link to={step.to} className="lc-node flex items-center gap-2.5" style={{ height: STEP_H }} {...events(s, step)}>
                    <span className="lc-soma h-4 w-4 shrink-0 rounded-full bg-ink" />
                    <span className="lc-name text-lg font-medium leading-tight md:max-xl:w-64 md:max-xl:shrink-0">{step.name}</span>
                    <span className="hidden min-w-0 leading-tight md:max-xl:block">{step.blurb}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>

      {open && (
        <Link
          key={item.to}
          to={item.to}
          tabIndex={-1}
          onPointerEnter={() => { clearTimeout(closing.current); clearTimeout(opening.current); }}
          onPointerLeave={(e) => e.pointerType === 'mouse' && hideSoon()}
          className="lc-box group absolute z-10 flex flex-col rounded-[2rem] border-[3px] border-ink bg-white p-6"
          style={{ left: open.x, top: open.y, width: BOX, height: BOX, transformOrigin: 'left center' }}
        >
          <span className="flex items-start justify-between gap-3">
            <span className="h3 text-2xl">{item.name}</span>
            <span className="-mr-1 -mt-1 shrink-0 rounded-2xl p-1.5" style={{ background: open.stage.phase.color }}><StageArt id={open.stage.id} className="h-16 w-16" /></span>
          </span>
          <span id="lc-box" className="mt-3 block text-[1.05rem] leading-snug">{item.blurb}</span>
          <span className="btn btn-main mt-auto w-full group-hover:bg-ink">Show more <ArrowRight size={18} aria-hidden="true" /></span>
        </Link>
      )}
    </div>
  );
};

export default LifecycleFlow;
