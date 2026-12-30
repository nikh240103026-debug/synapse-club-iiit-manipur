import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Search, ShieldCheck, UserRound, X } from 'lucide-react';
import Logo from './Logo';
import CommandPalette from './CommandPalette';
import { useAccess } from '../lib/access';
import { GALLERY_NAV, JOIN_NAV, MORE_NAV, NAV, SHOWCASE_NAV, STUDENT_NAV } from '../lib/links';
import { REGIONS } from '../lib/regions';
import { LIFECYCLE } from '../lib/lifecycle';

const HOME = { color: '#15122e', on: '#ffffff' };
const STUDENTS = REGIONS.leaderboard;
const EXTRA = { [STUDENT_NAV.to]: STUDENTS, [SHOWCASE_NAV.to]: REGIONS.programmes, [GALLERY_NAV.to]: REGIONS.events, [JOIN_NAV.to]: REGIONS.leaderboard, [LIFECYCLE.to]: LIFECYCLE };
const toneOf = (to) => EXTRA[to] ?? REGIONS[to.slice(1)] ?? HOME;

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { signedIn, team, unread } = useAccess();
  const profile = signedIn ? { to: '/profile', label: unread ? `My profile, ${unread} unread` : 'My profile' } : { to: STUDENT_NAV.to, label: 'Student profiles' };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-paper">
      <div className="wrap flex h-20 items-center justify-between gap-6">
        <Link to="/" onClick={() => setMenuOpen(false)} className="group flex items-center gap-3">
          <Logo className="h-11 w-11 transition-colors group-hover:text-cobalt" />
          <span>
            <span className="block font-display text-xl font-extrabold leading-none tracking-tight">SYNAPSE</span>
            <span className="mt-1 block whitespace-nowrap text-[13px] leading-none text-muted">AI-ML-DS Club, IIITM</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 min-[78rem]:flex">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              style={({ isActive }) => (isActive ? { background: toneOf(item.to).color, color: toneOf(item.to).on } : undefined)}
              className={({ isActive }) =>
                `flex min-h-11 items-center rounded-2xl px-3 font-semibold transition-colors ${isActive ? '' : 'hover:bg-surface'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search the site"
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-2xl transition-colors hover:bg-line md:bg-surface md:px-4"
          >
            <Search size={18} />
            <span className="hidden text-sm md:inline min-[78rem]:hidden min-[96rem]:inline">Search</span>
            <kbd className="hidden whitespace-nowrap font-sans text-sm text-muted min-[96rem]:inline">Ctrl K</kbd>
          </button>
          {team?.level > 0 && (
            <NavLink
              to="/admin"
              onClick={() => setMenuOpen(false)}
              aria-label="Admin panel"
              title="Admin panel"
              className={({ isActive }) =>
                `flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-2xl font-semibold transition-colors min-[96rem]:px-4 ${isActive ? 'bg-ink text-white' : 'hover:bg-line md:bg-surface'}`
              }
            >
              <ShieldCheck size={18} />
              <span className="hidden text-sm min-[96rem]:inline">Admin</span>
            </NavLink>
          )}
          <NavLink
            to={profile.to}
            onClick={() => setMenuOpen(false)}
            aria-label={profile.label}
            title={profile.label}
            className={({ isActive }) =>
              `relative flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-2xl font-semibold transition-colors min-[96rem]:px-4 ${isActive ? 'bg-sun' : 'hover:bg-line md:bg-surface'}`
            }
          >
            <UserRound size={18} />
            <span className="hidden text-sm min-[96rem]:inline">{signedIn ? 'Profile' : 'Students'}</span>
            {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cobalt px-1 text-xs font-bold text-white" aria-hidden="true">{unread}</span>}
          </NavLink>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="flex h-11 w-11 items-center justify-center min-[78rem]:hidden"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain bg-paper min-[78rem]:hidden">
          <ul className="wrap animate-rise space-y-2 py-2">
            {[...NAV, ...MORE_NAV].map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMenuOpen(false)}
                  style={{ background: toneOf(item.to).color, color: toneOf(item.to).on }}
                  className="block rounded-3xl px-6 py-5 font-display text-3xl font-bold tracking-tight"
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {searchOpen && <CommandPalette onClose={() => setSearchOpen(false)} />}
    </header>
  );
};

export default Navbar;
