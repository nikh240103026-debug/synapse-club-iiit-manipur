import { content } from './content';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Sorts dates typed as "31st Jan 2026", "Jan 11, 2026" or "Nov 2025". Anything else counts as oldest. */
const dayOf = (text) => {
  const year = text.match(/\b20\d\d\b/)?.[0] ?? 0;
  const month = MONTHS.indexOf(text.match(/[a-z]{3,}/i)?.[0].slice(0, 3).toLowerCase()) + 1;
  const day = text.match(/\b(\d{1,2})(st|nd|rd|th)?\b/i)?.[1] ?? 0;
  return year * 10000 + month * 100 + Number(day);
};

/** Events with photos, the newest first. Photos are added under Event pages in the admin panel. */
export const albums = Object.entries(content.events)
  .filter(([, e]) => e.images.length > 0)
  .map(([slug, e]) => ({ slug, name: e.name, date: e.date, images: e.images }))
  .sort((a, b) => dayOf(b.date) - dayOf(a.date));
