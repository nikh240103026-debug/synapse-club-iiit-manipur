import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SIZE, links, nodes, regions } from '../lib/connectome';
import { REGIONS } from '../lib/regions';
import { isExternal } from '../lib/links';
import { LOGO_PATH } from '../assets/logo-path';

const C = SIZE / 2;

/** Interactive map of the club. Every dot is a real person, session, event or page. */
const Connectome = ({ className = '' }) => {
  const [active, setActive] = useState(null); // node or region id
  const navigate = useNavigate();
  const node = nodes.find((n) => n.id === active);
  const region = regions.find((r) => r.id === active);
  const lit = (l) => l.a === active || l.b === active || l.region === active;
  const near = node && new Set(links.filter(lit).flatMap((l) => [l.a, l.b]));
  const go = (to) => (isExternal(to) ? window.open(to, '_blank', 'noopener') : navigate(to));

  return (
    <div className={`relative ${className}`} onPointerLeave={() => setActive(null)}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="block w-full" role="group" aria-label="Map of the club">
        <defs>
          {regions.map((r) => <path key={r.id} id={`label-${r.id}`} d={r.labelPath} />)}
        </defs>

        <g fill="none" strokeLinecap="round" aria-hidden="true">
          {links.map((l) => (
            <path
              key={`${l.a}${l.b}`}
              d={l.d}
              stroke={REGIONS[l.region].color}
              strokeWidth={active && lit(l) ? 3.5 : 2}
              opacity={active ? (lit(l) ? 1 : 0.1) : 0.5}
              style={{ transition: 'opacity .2s' }}
            />
          ))}
          {!active && links.filter((_, i) => i % 5 === 0).map((l, i) => (
            <path key={l.d} d={l.d} pathLength="1" className="signal" stroke={REGIONS[l.region].color} strokeWidth="11" style={{ animationDelay: `${(i * 1.7) % 5}s` }} />
          ))}
        </g>

        {regions.map((r) => (
          <a
            key={r.id}
            href={r.to}
            aria-label={r.label}
            onClick={(e) => { e.preventDefault(); go(r.to); }}
            onPointerEnter={() => setActive(r.id)}
            onFocus={() => setActive(r.id)}
            onBlur={() => setActive(null)}
          >
            <path d={r.band} fill="none" stroke={r.color} strokeWidth={active === r.id ? 26 : 18} style={{ transition: 'stroke-width .2s' }} />
            <path d={r.band} fill="none" stroke="transparent" strokeWidth="70" />
            <text className="fill-ink font-display text-[27px] font-bold" textAnchor="middle">
              <textPath href={`#label-${r.id}`} startOffset="50%">{r.label}</textPath>
            </text>
          </a>
        ))}

        <g aria-hidden="true">
          {nodes.map((n) => {
            const { color } = REGIONS[n.region];
            const dim = active && !(near?.has(n.id) || n.id === active || n.region === active);
            return (
              <g
                key={n.id}
                onPointerEnter={() => setActive(n.id)}
                onClick={() => go(n.to)}
                className="cursor-pointer"
                opacity={dim ? 0.3 : 1}
                style={{ transition: 'opacity .2s' }}
              >
                <circle cx={n.x} cy={n.y} r="28" fill="transparent" />
                <line x1={n.bar[0][0]} y1={n.bar[0][1]} x2={n.bar[1][0]} y2={n.bar[1][1]} stroke={color} strokeWidth="13" strokeLinecap="round" />
                <circle cx={n.x} cy={n.y} r={active === n.id ? 13 : 9} fill={active === n.id ? 'var(--color-ink)' : color} />
              </g>
            );
          })}
        </g>

        <g pointerEvents="none">
          <circle cx={C} cy={C} r="118" fill="var(--color-paper)" />
          <g fill="var(--color-ink)" opacity={node ? 0 : 1} transform={`translate(${C - 100} ${C - 99.5}) scale(${200 / 1206})`}>
            <path fillRule="evenodd" d={LOGO_PATH} fill={region ? region.color : 'var(--color-ink)'} style={{ transition: 'fill .2s' }} />
          </g>
        </g>
      </svg>
      {node && (
        <p className="pointer-events-none absolute left-1/2 top-1/2 w-[25%] -translate-x-1/2 -translate-y-1/2 text-center leading-tight">
          <span className="block font-display text-[clamp(0.8rem,1.5vw,1.25rem)] font-bold">{node.title}</span>
          <span className="mt-1 hidden text-sm text-muted sm:block">{node.detail}</span>
        </p>
      )}
    </div>
  );
};

export default Connectome;
