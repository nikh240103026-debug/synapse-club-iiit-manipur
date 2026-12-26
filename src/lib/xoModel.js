import { MLP, seeded } from './mlp';

/** Tells a hand-drawn X from an O on a 7 x 7 grid, and explains itself by occlusion. */
export const GRID = 7;
const CELLS = GRID * GRID;

const draw = (kind, { cx, cy, r }) =>
  Array.from({ length: CELLS }, (_, i) => {
    const x = (i % GRID) - cx;
    const y = Math.floor(i / GRID) - cy;
    if (kind === 'X') return Math.abs(Math.abs(x) - Math.abs(y)) < 0.6 && Math.abs(x) <= r + 0.3 ? 1 : 0;
    return Math.abs(Math.hypot(x, y) - r) < 0.6 ? 1 : 0;
  });

export const EXAMPLES = { X: draw('X', { cx: 3, cy: 3, r: 2.6 }), O: draw('O', { cx: 3, cy: 3, r: 2.6 }) };

/** Trains from scratch in the visitor's browser on shifted, resized, noisy shapes. */
export const trainModel = () => {
  const rnd = seeded(42);
  const rows = Array.from({ length: 260 }, (_, i) => {
    const shape = draw(i % 2 ? 'X' : 'O', { cx: 2.5 + rnd(), cy: 2.5 + rnd(), r: 1.7 + rnd() * 1.2 });
    return [...shape.map((v) => (rnd() < 0.05 ? 1 - v : v)), i % 2];
  });
  const net = new MLP([CELLS, 8, 1], 3);
  for (let i = 0; i < 90; i++) net.train(rows, 0.02);
  return net;
};

const probabilityOfX = (net, cells) => net.forward(cells).at(-1)[0];

/**
 * Flip each square in turn and measure how far the answer moves.
 * Positive: the square as drawn supports the answer. Negative: it argues against it.
 */
export const explain = (net, cells) => {
  const p = probabilityOfX(net, cells);
  const label = p >= 0.5 ? 'X' : 'O';
  // Compare in log-odds, so effects stay visible when the model is very sure.
  const score = (q) => {
    const c = Math.min(1 - 1e-6, Math.max(1e-6, q));
    return Math.log(c / (1 - c)) * (label === 'X' ? 1 : -1);
  };
  const base = score(p);
  const effects = cells.map((v, i) => base - score(probabilityOfX(net, cells.map((c, k) => (k === i ? 1 - v : c)))));
  const top = Math.max(...effects.map(Math.abs), 1e-6);
  return { label, confidence: label === 'X' ? p : 1 - p, effects: effects.map((e) => e / top) };
};
