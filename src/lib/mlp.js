/** A small fully-connected network (tanh hidden layers, sigmoid output) trained with Adam. */
export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const DATASETS = {
  xor: 'XOR',
  rings: 'Rings',
  spiral: 'Spiral',
};

/** Returns [x, y, label] rows with x and y in [-1, 1]. */
export const makeData = (kind, seed = 7, n = 160) => {
  const rnd = seeded(seed);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const label = i % 2;
    if (kind === 'xor') {
      const sx = rnd() < 0.5 ? -1 : 1;
      const sy = label ? -sx : sx;
      rows.push([sx * (0.12 + rnd() * 0.78), sy * (0.12 + rnd() * 0.78), label]);
    } else if (kind === 'rings') {
      const r = label ? 0.62 + rnd() * 0.28 : rnd() * 0.4;
      const a = rnd() * Math.PI * 2;
      rows.push([r * Math.cos(a), r * Math.sin(a), label]);
    } else {
      const t = i / n;
      const a = t * Math.PI * 2.6 + label * Math.PI;
      const r = 0.1 + t * 0.8;
      rows.push([r * Math.cos(a) + (rnd() - 0.5) * 0.05, r * Math.sin(a) + (rnd() - 0.5) * 0.05, label]);
    }
  }
  return rows;
};

export class MLP {
  constructor(sizes, seed = 1) {
    const rnd = seeded(seed);
    this.sizes = sizes;
    this.steps = 0;
    // One flat weight row per target neuron; the last entry is its bias.
    this.layers = sizes.slice(1).map((size, l) =>
      Array.from({ length: size }, () => {
        const n = sizes[l];
        const w = Float64Array.from({ length: n + 1 }, (_, i) => (i === n ? 0 : (rnd() * 2 - 1) * Math.sqrt(3 / n)));
        return { w, g: new Float64Array(n + 1), m: new Float64Array(n + 1), v: new Float64Array(n + 1) };
      }),
    );
  }

  /** Activations of every layer, input included. */
  forward(input) {
    const acts = [input];
    this.layers.forEach((layer, l) => {
      const prev = acts[l];
      const last = l === this.layers.length - 1;
      acts.push(
        layer.map(({ w }) => {
          let z = w[prev.length];
          for (let i = 0; i < prev.length; i++) z += w[i] * prev[i];
          return last ? 1 / (1 + Math.exp(-z)) : Math.tanh(z);
        }),
      );
    });
    return acts;
  }

  /** One full-batch step over [...inputs, label] rows. Returns mean cross-entropy loss and accuracy before the update. */
  train(rows, rate = 0.02) {
    let loss = 0;
    let right = 0;
    for (const row of rows) {
      const label = row[row.length - 1];
      const acts = this.forward(row.slice(0, -1));
      const p = acts.at(-1)[0];
      loss -= Math.log(Math.max(label ? p : 1 - p, 1e-9));
      right += p > 0.5 === (label === 1);
      let delta = [p - label];
      for (let l = this.layers.length - 1; l >= 0; l--) {
        const prev = acts[l];
        const back = new Array(prev.length).fill(0);
        this.layers[l].forEach((node, j) => {
          for (let i = 0; i < prev.length; i++) {
            node.g[i] += delta[j] * prev[i];
            back[i] += delta[j] * node.w[i];
          }
          node.g[prev.length] += delta[j];
        });
        delta = back.map((b, i) => b * (1 - prev[i] ** 2));
      }
    }
    const t = ++this.steps;
    for (const layer of this.layers)
      for (const { w, g, m, v } of layer)
        for (let i = 0; i < w.length; i++) {
          const grad = g[i] / rows.length;
          m[i] = 0.9 * m[i] + 0.1 * grad;
          v[i] = 0.999 * v[i] + 0.001 * grad * grad;
          w[i] -= (rate * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8);
          g[i] = 0;
        }
    return { loss: loss / rows.length, accuracy: right / rows.length };
  }
}
