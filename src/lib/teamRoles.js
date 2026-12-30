import { content } from './content';

const wordsOf = (name) => name.toLowerCase().normalize('NFKD').replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);

/** People in the core team on the Team page, leaving out empty places. */
export const coreTeam = () => content.team.core.filter((m) => m.role && wordsOf(m.name).length);

/**
 * The Team page entry for a student, found by name because that page has no emails. An initial such as
 * the A in "Jeevan A." matches any word that starts with it. Nothing is returned if two entries fit.
 */
export const onTeamPage = (name) => {
  const words = wordsOf(name ?? '');
  const fits = coreTeam().filter((m) => {
    const wanted = wordsOf(m.name);
    return wanted.length > 1 && wanted.every((w) => words.some((x) => (w.length === 1 ? x.startsWith(w) : x === w)));
  });
  return fits.length === 1 ? fits[0] : null;
};

/** Whether someone may change a person's place on the team. The database checks this too. */
export const mayManage = (team, email, level) => team.level === 4 || (email.toLowerCase() !== team.email && (level ?? -1) < team.level);
