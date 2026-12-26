import { content } from './content';

const { programmes: data } = content;

/** Drafts (published: false) stay out of the site until the club confirms them. */
export const programmes = data.programmes.filter((p) => p.published);

/** Only rules with an agreed number of points are shown. */
export const pointRules = data.pointRules.filter((r) => typeof r.points === 'number');

/** In-page links work from any page. */
export const linkOf = (p) => (p.link?.startsWith('#') ? `/programmes${p.link}` : p.link);
