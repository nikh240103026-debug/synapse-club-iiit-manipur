import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { DATASETS, MLP, makeData } from '../lib/mlp';
import { LAYERS, SIZES, drawLab, layoutFor, makeTiles, nodeAt, updateTiles } from '../lib/labCanvas';
import { prefersReducedMotion } from '../lib/motion';

const MAX_STEPS = 3000;
const EMPTY = { steps: 0, loss: null, accuracy: null, curve: [] };
const isDone = (s) => s.steps >= MAX_STEPS || (s.accuracy === 1 && s.loss < 0.015);

const fresh = (kind, seed) => {
  const model = { net: new MLP(SIZES, seed), rows: makeData(kind), tiles: makeTiles() };
  updateTiles(model.net, model.tiles);
  return model;
};

/** Loss over time. It falls towards the baseline as the network improves. */
const Curve = ({ values }) => {
  const top = Math.max(...values, 0.7);
  const points = values.map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 200},${54 - (v / top) * 48}`).join(' ');
  return (
    <svg viewBox="0 0 200 58" preserveAspectRatio="none" className="h-14 w-full" aria-hidden="true">
      <path d="M0 55H200" stroke="currentColor" strokeWidth="1" opacity=".35" />
      {values.length > 1 && <polyline points={points} fill="none" stroke="var(--color-sun)" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
    </svg>
  );
};

const NetworkLab = () => {
  const root = useRef(null);
  const canvas = useRef(null);
  const model = useRef(null);
  const layout = useRef(null);
  const focus = useRef(null);
  const paint = useRef(null);
  const [run, setRun] = useState({ kind: 'xor', seed: 1 });
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [stats, setStats] = useState(EMPTY);

  const restart = (next, play = true) => {
    model.current = null;
    setRun(next);
    setStats(EMPTY);
    setPlaying(play);
  };

  // Start by itself the first time it scrolls into view.
  useEffect(() => {
    let started = false;
    const seen = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting && !started) {
          started = true;
          if (!prefersReducedMotion()) setPlaying(true);
        }
      },
      { threshold: 0.25 },
    );
    seen.observe(root.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    model.current ??= fresh(run.kind, run.seed);
    const el = canvas.current;
    const g = el.getContext('2d');
    const flows = !prefersReducedMotion();
    let size = { w: 0, h: 0 };

    const draw = (time) => size.w && drawLab(g, size.w, size.h, layout.current, model.current, focus.current, flows ? time : null);
    paint.current = () => draw(performance.now());

    const resize = new ResizeObserver(() => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (!w) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = { w, h };
      layout.current = layoutFor(w, h);
      paint.current();
    });
    resize.observe(el);

    let raf = 0;
    let count = 0;
    let training = playing;
    const tick = (time) => {
      if (training) {
        const { net, rows, tiles } = model.current;
        const now = { ...net.train(rows), steps: net.steps };
        const done = isDone(now);
        count += 1;
        if (count % 3 === 0 || done) updateTiles(net, tiles);
        if (count % 6 === 0 || done) setStats((s) => ({ ...now, curve: [...s.curve, now.loss] }));
        if (done) {
          training = false;
          setPlaying(false);
        }
      }
      draw(time);
      if (training || flows) raf = requestAnimationFrame(tick);
    };
    if (visible && (playing || flows)) raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
    };
  }, [run, playing, visible]);

  const inspect = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    focus.current = layout.current && nodeAt(layout.current, e.clientX - b.left, e.clientY - b.top);
    e.currentTarget.style.cursor = focus.current ? 'crosshair' : '';
    paint.current?.();
  };
  const release = (e) => {
    if (e.pointerType !== 'mouse') return; // a tapped neuron stays selected until the next tap
    focus.current = null;
    paint.current?.();
  };

  const finished = isDone(stats);
  const toggle = () => (finished ? restart({ ...run, seed: run.seed + 1 }) : setPlaying(!playing));
  const status = playing ? 'Learning' : finished ? 'Solved' : stats.steps ? 'Paused' : 'Ready';

  return (
    <section id="lab" ref={root} className="px-2 py-3 sm:px-3">
      <div className="tile mx-auto max-w-[86rem] bg-ink text-white">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 className="h2 max-w-xl">Watch a neural network learn</h2>
          <p className="max-w-md text-white/80">
            This one is real and trains in your browser. Its job is to separate the coral points from the blue ones.
            Point at a neuron, or tap it, to see what it has learned.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="seg seg-dark" role="group" aria-label="Data pattern">
            {Object.entries(DATASETS).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={run.kind === id} onClick={() => restart({ kind: id, seed: run.seed })}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="btn min-w-40 bg-sun text-ink hover:bg-white" onClick={toggle}>
            {playing ? <Pause size={18} /> : <Play size={18} />}
            {playing ? 'Pause' : finished ? 'Train again' : 'Train'}
          </button>
          <button type="button" className="btn border-2 border-white/40 hover:border-white" onClick={() => restart({ ...run, seed: run.seed + 1 }, false)}>
            <RotateCcw size={18} /> Reset
          </button>
        </div>

        <canvas
          ref={canvas}
          role="img"
          aria-label={`Neural network with ${SIZES[0]} inputs, hidden layers of ${SIZES[1]} and ${SIZES[2]} neurons, and one answer: how it currently divides the ${DATASETS[run.kind]} points. ${LAYERS[3]} updates as it trains.`}
          onPointerMove={inspect}
          onPointerDown={inspect}
          onPointerLeave={release}
          className="mt-8 h-[41rem] w-full sm:h-[31rem]"
        />

        <dl className="mt-8 grid grid-cols-2 items-end gap-x-8 gap-y-6 border-t border-white/20 pt-6 tabular-nums sm:grid-cols-4 lg:grid-cols-[repeat(4,8rem)_1fr]">
          {[
            ['Status', status],
            ['Steps', stats.steps],
            ['Loss', stats.loss === null ? '–' : stats.loss.toFixed(3)],
            ['Accuracy', stats.accuracy === null ? '–' : `${Math.round(stats.accuracy * 100)}%`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-white/75">{k}</dt>
              <dd className="font-display text-2xl font-bold">{v}</dd>
            </div>
          ))}
          <div className="col-span-full lg:col-span-1">
            <dt className="text-white/75">Loss over time</dt>
            <dd><Curve values={stats.curve} /></dd>
          </div>
        </dl>

        <details className="mt-6 max-w-2xl text-white/80">
          <summary className="min-h-11 content-center font-semibold text-white">What am I looking at?</summary>
          <p className="mt-1">
            Each small square is a neuron, coloured by what it responds to. Lines are weights: thicker means stronger, blue
            is positive and coral is negative. Every step, backpropagation nudges all of them to reduce the loss. Spiral is
            the hardest pattern, so give it a few hundred steps.
          </p>
        </details>
      </div>
    </section>
  );
};

export default NetworkLab;
