import { content } from './content';
import { LIFECYCLE } from './lifecycle';

/** "#" is used in the data files as "not provided yet". */
export const hasLink = (url) => Boolean(url) && url !== '#';
export const isExternal = (url) => /^https?:/.test(url);

/** People listed under Contact in the footer. */
export const CONTACTS = content.site.contacts;
export const LINKEDIN_URL = content.site.linkedin;
export const NOTES_URL = content.site.notes;

/** Pages reached from other pages, the mobile menu, the footer and search, because the top bar is full. */
export const STUDENT_NAV = { to: '/students', label: 'Students' };
export const SHOWCASE_NAV = { to: '/showcase', label: 'Showcase' };
export const GALLERY_NAV = { to: '/gallery', label: 'Photos' };
export const JOIN_NAV = { to: '/join', label: 'Join' };
export const MORE_NAV = [JOIN_NAV, SHOWCASE_NAV, GALLERY_NAV, STUDENT_NAV];

export const NAV = [
  { to: '/', label: 'Home' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/resources', label: 'Resources' },
  { to: LIFECYCLE.to, label: LIFECYCLE.label },
  { to: '/calendar', label: 'Calendar' },
  { to: '/events', label: 'Events' },
  { to: '/team', label: 'Team' },
];

/** Event data holds a number, or words such as "28 TEAMS". */
export const participantsOf = (event) =>
  (/^\d+$/.test(event.participants) ? `${event.participants} participants` : `${event.participants}`.toLowerCase());
