/* One small moving picture per stage, on a 320 x 320 field. */
const W = '#fff';
const INK = 'var(--color-ink)';
const LINE = { fill: 'none', stroke: INK, strokeWidth: 10, strokeLinecap: 'round', strokeLinejoin: 'round' };
const grid = (n, size, gap, x0, y0) => Array.from({ length: n * n }, (_, i) => [x0 + (i % n) * (size + gap), y0 + Math.floor(i / n) * (size + gap), i]);

const ART = {
  frame: (
    <>
      {[130, 88, 46].map((r, i) => <rect key={r} x={160 - r} y={160 - r} width={r * 2} height={r * 2} rx={r * 0.5} fill={i % 2 ? INK : W} />)}
      <circle cx="160" cy="160" r="18" fill="var(--color-cobalt)" className="a-pulse" />
      <path d="M292 28 L186 134 M186 100 V134 H220" {...LINE} stroke="var(--color-cobalt)" />
    </>
  ),
  collect: (
    <>
      {grid(4, 46, 12, 50, 74).map(([x, y, i]) => (
        <rect key={i} x={x} y={y} width="46" height="46" rx="12" fill={i % 5 === 1 ? INK : W} className="a-drop" style={{ animationDelay: `${(i * 7 % 16) * 0.11}s` }} />
      ))}
      <path d="M26 200 V270 Q26 300 56 300 H264 Q294 300 294 270 V200" {...LINE} />
    </>
  ),
  clean: grid(5, 40, 12, 36, 36).map(([x, y, i]) => (
    <rect key={i} x={x} y={y} width="40" height="40" rx="8" fill={W} className={[3, 11, 17, 24].includes(i) ? 'a-fix' : undefined} style={{ animationDelay: `${i * 0.03}s` }} />
  )),
  explore: (
    <>
      {[40, 70, 130, 190, 215, 170, 90, 50].map((h, i) => <rect key={i} x={24 + i * 35} y={286 - h} width="25" height={h} rx="8" fill={W} />)}
      <g className="a-look">
        <circle cx="96" cy="170" r="50" {...LINE} fill="rgb(255 255 255 / 0.35)" />
        <path d="M132 206 L170 244" {...LINE} strokeWidth="16" />
      </g>
    </>
  ),
  features: (
    <>
      {[60, 110, 80].map((h, i) => <rect key={i} x={24 + i * 34} y={214 - h} width="24" height={h} rx="8" fill={W} className="a-grow" style={{ animationDelay: `${-i * 1.3}s` }} />)}
      <path d="M138 160 H172 M158 144 L174 160 L158 176" {...LINE} />
      <circle cx="244" cy="160" r="54" {...LINE} stroke={W} />
      <g className="a-spin">
        <circle cx="244" cy="160" r="54" fill="none" />
        <circle cx="244" cy="106" r="15" fill={INK} />
        <circle cx="244" cy="214" r="15" fill="var(--color-cobalt)" />
      </g>
    </>
  ),
  split: [[0, 34, W, 0], [1, 34, W, 0], [2, 34, W, 0], [3, 190, INK, -14], [4, 248, 'var(--color-cobalt)', -28]].map(([i, x, fill, d]) => (
    <g key={i} className={d ? 'a-part' : undefined} style={{ '--d': `${d}px` }}>
      {[0, 1, 2, 3].map((r) => <rect key={r} x={i < 3 ? x + i * 46 : x} y={66 + r * 50} width="38" height="38" rx="10" fill={fill} />)}
    </g>
  )),
  train: (
    <>
      <path d="M46 66 C96 250 118 262 158 236 S226 196 274 212" {...LINE} stroke={W} strokeWidth="14" />
      <path d="M30 40 V290 H292" {...LINE} />
      <circle r="20" fill="var(--color-cobalt)" className="a-roll" />
    </>
  ),
  tune: [[80, 70, 90], [160, 210, -100], [240, 110, 70]].map(([y, x, d], i) => (
    <g key={y}>
      <path d={`M40 ${y} H280`} {...LINE} stroke={W} strokeWidth="14" />
      <rect x={x} y={y - 26} width="36" height="52" rx="13" fill={i === 1 ? 'var(--color-cobalt)' : INK} className="a-slide" style={{ '--d': `${d}px`, animationDelay: `${-i * 1.7}s` }} />
    </g>
  )),
  evaluate: (
    <>
      <rect x="34" y="34" width="150" height="150" rx="34" fill={INK} />
      <rect x="196" y="34" width="90" height="150" rx="28" fill={W} />
      <rect x="34" y="196" width="150" height="90" rx="28" fill={W} />
      <rect x="196" y="196" width="90" height="90" rx="28" fill={INK} />
      <path d="M78 110 L102 134 L142 86" {...LINE} stroke={W} strokeWidth="13" pathLength="1" className="a-beat" />
      <circle cx="241" cy="241" r="14" fill="var(--color-sun)" className="a-pulse" />
    </>
  ),
  deploy: (
    <>
      <rect x="24" y="96" width="118" height="128" rx="30" fill={INK} />
      <circle cx="83" cy="160" r="24" fill="var(--color-cobalt)" className="a-pulse" />
      <rect x="206" y="58" width="92" height="204" rx="24" fill={W} />
      <rect x="236" y="74" width="32" height="8" rx="4" fill={INK} />
      {[0, 1.2, 2.4].map((d) => <circle key={d} cx="118" cy="160" r="12" fill="var(--color-sun)" className="a-send" style={{ animationDelay: `${d}s` }} />)}
    </>
  ),
  monitor: (
    <>
      <rect x="24" y="54" width="272" height="212" rx="36" fill={W} />
      <path d="M48 112 H272" {...LINE} strokeWidth="5" strokeDasharray="4 14" stroke="var(--color-coral)" />
      <path d="M48 186 H104 L124 150 L150 226 L178 92 L202 186 H272" {...LINE} pathLength="1" className="a-beat" />
    </>
  ),
  improve: (
    <>
      <g className="a-spin">
        <path d="M160 52 A108 108 0 0 1 268 160 M160 268 A108 108 0 0 1 52 160" {...LINE} strokeWidth="20" />
        <path d="M242 140 L268 166 L294 140 M26 180 L52 154 L78 180" {...LINE} strokeWidth="16" />
      </g>
      <rect x="112" y="112" width="96" height="96" rx="28" fill={W} />
      <path d="M160 182 V140 M140 158 L160 138 L180 158" {...LINE} stroke="var(--color-cobalt)" />
    </>
  ),
};

const StageArt = ({ id, className }) => (
  <svg viewBox="0 0 320 320" aria-hidden="true" className={`lc-art ${className}`}>{ART[id]}</svg>
);

export default StageArt;
