/** "#" is used in the data files as "not provided yet". */
export const hasLink = (url) => Boolean(url) && url !== '#';
export const isExternal = (url) => /^https?:/.test(url);

/** People listed under Contact in the footer. */
export const CONTACTS = [
  { name: 'Nikhil Raj', role: 'Senior Member', email: 'nikh240103026@iiitmanipur.ac.in', linkedin: 'https://www.linkedin.com/in/nikhil-raj-bb8676320' },
  { name: 'Saurabh Sati', role: 'Senior Member', email: 'saur240103024@iiitmanipur.ac.in', linkedin: 'https://www.linkedin.com/in/saurabh-sati-709b09313/' },
];
export const LINKEDIN_URL = 'https://www.linkedin.com/in/synapse-iiitm-b57800290/';
export const NOTES_URL = 'https://github.com/PhoenixSO/Synapse_Notes';

/** Pages reached from the profile button, the mobile menu, the footer and search. */
export const STUDENT_NAV = { to: '/students', label: 'Students' };

export const NAV = [
  { to: '/', label: 'Home' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/resources', label: 'Resources' },
  { to: '/calendar', label: 'Calendar' },
  { to: '/team', label: 'Team' },
];
