/** "#" is used in the data files as "not provided yet". */
export const hasLink = (url) => Boolean(url) && url !== '#';
export const isExternal = (url) => /^https?:/.test(url);

export const CONTACT_EMAIL = 'shiv230102037@iiitmanipur.ac.in';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/synapse-iiitm-b57800290/';
export const NOTES_URL = 'https://github.com/PhoenixSO/Synapse_Notes';

export const NAV = [
  { to: '/', label: 'Home' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/resources', label: 'Resources' },
  { to: '/calendar', label: 'Calendar' },
  { to: '/team', label: 'Team' },
];
