/* Drawing for the neural lab: the network and its answer share one canvas. */
export const SIZES = [2, 6, 5, 1];
export const LAYERS = ['Inputs', 'Hidden layer 1', 'Hidden layer 2', 'Answer'];
const GRID = 40;
const POS = [124, 200, 255]; // sky
const NEG = [255, 111, 97]; // coral
const ZERO = [36, 31, 74];
const OUT = SIZES.length - 1;

export const makeTiles = () =>
  SIZES.map((n) =>
    Array.from({ length: n }, () => {
      const c = document.createElement('canvas');
      c.width = c.height = GRID;
      return c;
    }),
  );

/** Repaint every neuron's tile with what it responds to across the input square. */
export const updateTiles = (net, tiles) => {
  const images = tiles.map((layer) => layer.map((c) => c.getContext('2d').createImageData(GRID, GRID)));
  for (let j = 0; j < GRID; j++)
    for (let i = 0; i < GRID; i++) {
      const acts = net.forward([((i + 0.5) / GRID) * 2 - 1, 1 - ((j + 0.5) / GRID) * 2]);
      acts.forEach((layer, l) =>
        layer.forEach((a, n) => {
          const v = l === OUT ? a * 2 - 1 : a;
          const to = v > 0 ? POS : NEG;
          const t = Math.min(1, Math.abs(v)) * 0.92;
          const { data } = images[l][n];
          const at = (j * GRID + i) * 4;
          for (let c = 0; c < 3; c++) data[at + c] = ZERO[c] + (to[c] - ZERO[c]) * t;
          data[at + 3] = 255;
        }),
      );
    }
  tiles.forEach((layer, l) => layer.forEach((c, n) => c.getContext('2d').putImageData(images[l][n], 0, 0)));
};

/** Left to right on wide screens, top to bottom on phones. */
export const layoutFor = (w, h) => {
  const wide = w >= 640;
  const head = 34;
  const nodes = [];
  if (wide) {
    const plane = Math.min(h - head, w * 0.38) - 6; // leaves room for the outline
    const size = Math.min(58, (h - head) / 6 - 14);
    const span = w - plane - size - 70;
    SIZES.slice(0, OUT).forEach((n, l) => {
      const pitch = (h - head) / 6;
      for (let i = 0; i < n; i++)
        nodes.push({ l, n: i, size, x: size / 2 + 2 + (l / 2) * span, y: head + (h - head) / 2 + (i - (n - 1) / 2) * pitch });
    });
    return { wide, nodes, plane: { x: w - plane - 3, y: head + (h - head - plane) / 2, size: plane } };
  }
  const size = Math.min(46, w / 6 - 8);
  const row = size + 62;
  const planeSize = Math.min(w, h - row * 3 - 26) - 6;
  SIZES.slice(0, OUT).forEach((n, l) => {
    for (let i = 0; i < n; i++)
      nodes.push({ l, n: i, size, x: w / 2 + (i - (n - 1) / 2) * (w / 6), y: 28 + size / 2 + l * row });
  });
  return { wide, nodes, plane: { x: (w - planeSize) / 2, y: row * 3 + 26, size: planeSize } };
};

export const nodeAt = (layout, x, y) =>
  layout.nodes.find((n) => Math.abs(n.x - x) < n.size / 2 + 5 && Math.abs(n.y - y) < n.size / 2 + 5) ?? null;

const box = (g, x, y, s, r) => {
  g.beginPath();
  g.roundRect(x, y, s, s, r);
};

export const drawLab = (g, w, h, layout, { net, rows, tiles }, focus, time) => {
  const { wide, nodes, plane } = layout;
  const find = (l, n) => nodes.find((k) => k.l === l && k.n === n);
  const isFocus = (l, n) => focus && focus.l === l && focus.n === n;
  g.clearRect(0, 0, w, h);

  // Connections, with signals flowing towards the answer.
  net.layers.forEach((layer, l) =>
    layer.forEach(({ w: weights }, j) => {
      for (let i = 0; i < SIZES[l]; i++) {
        const a = find(l, i);
        const b = l + 1 === OUT
          ? wide ? { x: plane.x, y: plane.y + plane.size / 2, size: 0 } : { x: w / 2, y: plane.y, size: 0 }
          : find(l + 1, j);
        const from = wide ? [a.x + a.size / 2, a.y] : [a.x, a.y + a.size / 2];
        const to = wide ? [b.x - b.size / 2, b.y] : [b.x, b.y - b.size / 2];
        const c1 = wide ? [(from[0] + to[0]) / 2, from[1]] : [from[0], (from[1] + to[1]) / 2];
        const c2 = wide ? [(from[0] + to[0]) / 2, to[1]] : [to[0], (from[1] + to[1]) / 2];
        const v = weights[i];
        const strength = Math.min(1, Math.abs(v) / 2.2);
        const shown = !focus || isFocus(l, i) || isFocus(l + 1, j);
        const color = v > 0 ? POS : NEG;
        g.strokeStyle = `rgba(${color},${shown ? 0.16 + strength * 0.5 : 0.05})`;
        g.lineWidth = 1 + strength * 4;
        g.beginPath();
        g.moveTo(...from);
        g.bezierCurveTo(...c1, ...c2, ...to);
        g.stroke();
        if (!shown || strength < 0.18 || time === null) continue;
        const t = (time * 0.00045 + (i * 7 + j * 3 + l * 5) * 0.137) % 1;
        const u = 1 - t;
        const p = [0, 1].map((k) => u ** 3 * from[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * to[k]);
        g.fillStyle = `rgb(${color})`;
        g.beginPath();
        g.arc(p[0], p[1], 1.8 + strength * 2.6, 0, Math.PI * 2);
        g.fill();
      }
    }),
  );

  g.imageSmoothingQuality = 'high';
  for (const { l, n, x, y, size } of nodes) {
    g.save();
    g.globalAlpha = 1;
    box(g, x - size / 2, y - size / 2, size, size * 0.26);
    g.fillStyle = '#15122e';
    g.fill();
    g.clip();
    g.drawImage(tiles[l][n], x - size / 2, y - size / 2, size, size);
    g.restore();
    g.strokeStyle = isFocus(l, n) ? '#ffc93c' : 'rgba(255,255,255,.75)';
    g.lineWidth = isFocus(l, n) ? 4 : 1.5;
    box(g, x - size / 2, y - size / 2, size, size * 0.26);
    g.stroke();
  }

  // The answer, or a close-up of the neuron being inspected.
  const shownTile = focus ? tiles[focus.l][focus.n] : tiles[OUT][0];
  g.save();
  box(g, plane.x, plane.y, plane.size, 28);
  g.clip();
  g.drawImage(shownTile, plane.x, plane.y, plane.size, plane.size);
  for (const [x, y, label] of rows) {
    g.fillStyle = `rgb(${label ? POS : NEG})`;
    g.strokeStyle = '#15122e';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(plane.x + ((x + 1) / 2) * plane.size, plane.y + ((1 - y) / 2) * plane.size, 6, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  g.restore();
  g.strokeStyle = focus ? '#ffc93c' : 'rgba(255,255,255,.75)';
  g.lineWidth = focus ? 4 : 1.5;
  box(g, plane.x, plane.y, plane.size, 28);
  g.stroke();

  g.fillStyle = 'rgba(255,255,255,.85)';
  g.font = '600 15px "Funnel Sans Variable", "Segoe UI", sans-serif';
  LAYERS.forEach((label, l) => {
    const text = l === OUT && focus ? `Neuron ${focus.n + 1}, ${LAYERS[focus.l].toLowerCase()}` : label;
    if (wide) {
      g.textAlign = l === 0 ? 'left' : l === OUT ? 'left' : 'center';
      g.fillText(text, l === 0 ? 0 : l === OUT ? plane.x + 4 : find(l, 0).x, 16);
    } else {
      g.textAlign = 'center';
      g.lineWidth = 6;
      g.strokeStyle = '#15122e';
      const y = l === OUT ? plane.y - 12 : find(l, 0).y - find(l, 0).size / 2 - 11;
      g.strokeText(text, w / 2, y);
      g.fillText(text, w / 2, y);
    }
  });
};
