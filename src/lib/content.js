/**
 * Everything the site shows. The files in src/data are the starting point, and parts published from
 * the admin panel replace them. If the database cannot be reached, the built-in files are used.
 */
import announcements from '../data/announcements.json';
import events from '../data/hackathondata.json';
import leaderboard from '../data/leaderboard.json';
import papers from '../data/papers.json';
import programmes from '../data/programmes.json';
import projects from '../data/projects.json';
import resources from '../data/resources.json';
import schedule from '../data/schedule.json';
import site from '../data/site.json';
import skills from '../data/skills.json';
import team from '../data/team.json';
import { problemIn } from './contentSchema';

export const builtIn = { announcements, events, leaderboard, papers, programmes, projects, resources, schedule, site, skills, team };
export const content = { ...builtIn };

const CACHE = 'synapse-content';
const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE));
  } catch {
    return null;
  }
};
const writeCache = (parts) => {
  try {
    localStorage.setItem(CACHE, JSON.stringify(parts));
  } catch { /* storage is full or blocked; the next visit asks the database again */ }
};

/** Remembers a part that was just published, so the editor sees it on the next page load. */
export const remember = (key, value) => {
  const parts = { ...readCache() };
  if (value === null) delete parts[key];
  else parts[key] = value;
  writeCache(parts);
};

/** A part that would break a page is skipped, and its built-in version stays. */
const apply = (parts) => {
  for (const key of Object.keys(builtIn)) {
    if (!parts || !Object.hasOwn(parts, key)) continue;
    const problem = problemIn(key, parts[key]);
    if (problem) console.warn(`Published ${key} was skipped. ${problem}`);
    else content[key] = parts[key];
  }
};

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Runs once before the app starts. index.html begins the download so it overlaps with the scripts. */
export const loadContent = async () => {
  const cached = readCache();
  const fresh = Promise.resolve(window.siteContent).then((parts) => {
    if (parts) writeCache(parts);
    return parts;
  }).catch(() => null);
  apply((await Promise.race([fresh, wait(cached ? 800 : 2500)])) ?? cached);
};
