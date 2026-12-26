import { useRef, useState } from 'react';
import { Eraser } from 'lucide-react';
import { EXAMPLES, GRID, explain, trainModel } from '../lib/xoModel';

const colorOf = (e) => `color-mix(in srgb, ${e > 0 ? 'var(--color-mint)' : 'var(--color-coral)'} ${Math.round(Math.abs(e) ** 0.7 * 100)}%, #2b2752)`;

/** Draw a shape, get an answer, and see which squares the answer rested on. */
const ExplainDemo = () => {
  const [net] = useState(trainModel);
  const [cells, setCells] = useState(EXAMPLES.X);
  const brush = useRef(null); // 1 draws, 0 erases, null is idle
  const blank = cells.every((c) => !c);
  const result = blank ? null : explain(net, cells);

  const paint = (i, v) => setCells((old) => (old[i] === v ? old : old.map((c, k) => (k === i ? v : c))));
  const cellAt = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * GRID);
    const y = Math.floor(((e.clientY - box.top) / box.height) * GRID);
    return x >= 0 && y >= 0 && x < GRID && y < GRID ? y * GRID + x : -1;
  };

  return (
    <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
      <div>
        <h3 className="h3">1. Draw an X or an O</h3>
        <div
          role="group"
          aria-label="Drawing grid"
          className="mt-4 grid aspect-square touch-none select-none grid-cols-7 gap-1"
          onPointerDown={(e) => {
            const i = cellAt(e);
            if (i < 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            brush.current = 1 - cells[i];
            paint(i, brush.current);
          }}
          onPointerMove={(e) => {
            const i = cellAt(e);
            if (brush.current !== null && i >= 0) paint(i, brush.current);
          }}
          onPointerUp={() => { brush.current = null; }}
          onPointerCancel={() => { brush.current = null; }}
        >
          {cells.map((c, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={c === 1}
              aria-label={`Row ${Math.floor(i / GRID) + 1}, column ${(i % GRID) + 1}`}
              onClick={(e) => e.detail === 0 && paint(i, 1 - c)} // keyboard only; the pointer is handled above
              className={`rounded-lg ${c ? 'bg-white' : 'bg-white/12 hover:bg-white/25'}`}
            />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.keys(EXAMPLES).map((k) => (
            <button key={k} type="button" className="btn border-2 border-white/40 hover:border-white" onClick={() => setCells(EXAMPLES[k])}>
              Example {k}
            </button>
          ))}
          <button type="button" className="btn border-2 border-white/40 hover:border-white" onClick={() => setCells(cells.map(() => 0))}>
            <Eraser size={18} /> Clear
          </button>
        </div>
      </div>

      <div>
        <h3 className="h3">2. See why the model decided</h3>
        <div role="img" aria-label="Heatmap of the squares that supported or opposed the answer" className="mt-4 grid aspect-square grid-cols-7 gap-1">
          {cells.map((c, i) => (
            <span key={i} className="flex items-center justify-center rounded-lg" style={{ background: result ? colorOf(result.effects[i]) : '#2b2752' }}>
              {c === 1 && <span className="h-[28%] w-[28%] rounded-full bg-ink" />}
            </span>
          ))}
        </div>
        <p className="mt-4 min-h-13 font-display text-3xl font-bold" aria-live="polite">
          {result ? `It says ${result.label}, ${Math.min(99, Math.round(result.confidence * 100))}% sure` : 'Nothing to explain yet'}
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-white/85">
          <li className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-mint" /> Supports the answer</li>
          <li className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-coral" /> Argues against it</li>
        </ul>
      </div>
    </div>
  );
};

export default ExplainDemo;
