import { builtIn } from './content';

/** Classes on the calendar right now, from the site_content function. Newer than the copy loaded with the page. */
export const classesFrom = (published) => (published.schedule ?? builtIn.schedule).sessions;
