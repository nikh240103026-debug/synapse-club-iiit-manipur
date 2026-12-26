import { SIZE, links, nodes, regions } from '../lib/connectome';
import { REGIONS } from '../lib/regions';

/** Title block for interior pages: the connectome turned so this page's region faces the title. */
const PageHeader = ({ title, children, region = 'team' }) => {
  const { color, on } = REGIONS[region];
  const { mid } = regions.find((r) => r.id === region);
  return (
    <div className="px-2 pt-2 sm:px-3">
      <header className="relative mx-auto max-w-[86rem] overflow-hidden rounded-[2rem]" style={{ background: color, color: on }}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          className="absolute left-[62%] top-1/2 w-[58rem] -translate-y-1/2 max-lg:left-[70%] max-lg:w-[40rem] max-md:opacity-[0.18]"
        >
          <g transform={`rotate(${270 - mid} ${SIZE / 2} ${SIZE / 2})`}>
            {links.map((l) => {
              const own = l.a.startsWith(region) || l.b.startsWith(region);
              return <path key={`${l.a}${l.b}`} d={l.d} strokeWidth={own ? 2.5 : 1.2} opacity={own ? 0.7 : 0.25} />;
            })}
            {regions.map((r) => <path key={r.id} d={r.band} strokeWidth="18" strokeLinecap="butt" opacity={r.id === region ? 1 : 0.2} />)}
            {nodes.map((n) => (
              <circle key={n.id} cx={n.x} cy={n.y} r={n.region === region ? 13 : 7} fill="currentColor" stroke="none" opacity={n.region === region ? 1 : 0.35} />
            ))}
          </g>
        </svg>
        <div className="wrap relative flex min-h-80 animate-rise flex-col justify-end pb-10 pt-20 md:min-h-[26rem] md:pb-14">
          <h1 className="h1 max-w-[62%] max-lg:max-w-full">{title}</h1>
          <div className="mt-5 max-w-lg text-lg leading-snug">{children}</div>
        </div>
      </header>
    </div>
  );
};

export default PageHeader;
