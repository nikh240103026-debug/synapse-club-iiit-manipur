import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import events from '../data/hackathondata.json';
import { NAV, STUDENT_NAV } from '../lib/links';

const SITE = 'SYNAPSE | AI-ML-DS Club, IIIT Manipur';

const PAGES = [...NAV, STUDENT_NAV, { to: '/profile', label: 'My profile' }, { to: '/privacy', label: 'Privacy policy' }];

const titleFor = (pathname) => {
  const slug = pathname.match(/^\/leaderboard\/([^/]+)/)?.[1];
  const name = slug ? events[slug]?.name : PAGES.find((n) => n.to === pathname)?.label;
  if (pathname === '/') return SITE;
  if (pathname.startsWith('/students/')) return 'Student profile | SYNAPSE';
  return `${name ?? 'Page not found'} | SYNAPSE`;
};

/** Scrolls to the top on navigation, or to the #target when the URL has one. */
const RouteEffects = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    document.title = titleFor(pathname);
  }, [pathname]);

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return undefined;
    }
    const id = decodeURIComponent(hash.slice(1));
    const timer = setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60);
    return () => clearTimeout(timer);
  }, [pathname, hash]);

  return null;
};

export default RouteEffects;
