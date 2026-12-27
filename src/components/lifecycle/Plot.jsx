import { useLayoutEffect, useRef, useState } from 'react';

/** An SVG drawn at its real pixel size, so text stays readable on phones. children gets the width. */
export const Plot = ({ height, label, children, className = '', ...rest }) => {
  const box = useRef(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => setW(el.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={className} style={{ height }} {...rest}>
      <svg width={w} height={height} role="img" aria-label={label} className="block overflow-visible">{children(w)}</svg>
    </div>
  );
};

/** Slider for the dark demo panels. */
export const Slider = ({ label, value, shown, ...rest }) => (
  <label className="block">
    <span className="flex justify-between gap-4"><span>{label}</span><strong className="whitespace-nowrap font-semibold tabular-nums">{shown ?? value}</strong></span>
    <input type="range" className="lc-range" value={value} aria-valuetext={String(shown ?? value)} {...rest} />
  </label>
);

export const Choice = ({ label, options, value, onChange }) => (
  <div className="seg seg-dark" role="group" aria-label={label}>
    {options.map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}
  </div>
);

export const Act = (props) => <button type="button" className="btn border-2 border-white/40 enabled:hover:border-white disabled:opacity-45" {...props} />;

export const Key = ({ items }) => (
  <ul className="flex flex-wrap gap-x-6 gap-y-1">
    {items.map(([color, text]) => <li key={text} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: color }} />{text}</li>)}
  </ul>
);
