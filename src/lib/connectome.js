import { sessions, formatDate } from './schedule';
import { NOTES_URL } from './links';
import { programmes, linkOf } from './programmes';
import { REGIONS } from './regions';
import { content } from './content';

const { team, events, leaderboard } = content;

export const SIZE = 860;
const C = SIZE / 2;
export const RING = 316; // where the nodes sit
const BAND = 376; // coloured region band
const GAP = 4; // degrees between regions

const top = Math.max(...leaderboard.weekly.map((m) => m.points), 1);

// weight (0 to 1) sets the length of a node's bar.
const groups = {
  team: team.core
    .filter((m) => m.name !== '--')
    .map((m) => ({ title: m.name, detail: m.role, to: '/team', weight: 0.8 })),
  calendar: sessions.slice(-10).map((s) => ({
    title: s.title, detail: formatDate(s.date), to: `/calendar?session=${s.id}`, weight: (s.endsAt - s.startsAt) / 5400000,
  })),
  programmes: programmes.map((p) => ({ title: p.name, detail: p.tagline, to: linkOf(p), weight: 0.8 })),
  resources: [
    { title: 'Skills in demand', detail: 'What employers ask for', to: '/resources#skills', weight: 1 },
    { title: 'Project ideas', detail: 'Work that proves skill', to: '/resources#projects', weight: 1 },
    { title: 'Paper shelf', detail: 'Research worth reading', to: '/resources#papers', weight: 1 },
    { title: 'Free courses', detail: 'Courses and books', to: '/resources#courses', weight: 0.8 },
    { title: 'ML life cycle', detail: '12 stages with full notes', to: '/mldlc', weight: 1 },
    { title: 'All session notes', detail: 'GitHub repository', to: NOTES_URL, weight: 0.8 },
    { title: 'Neural lab', detail: 'Train a network', to: '/#lab', weight: 0.8 },
  ],
  events: Object.entries(events).map(([slug, e]) => ({
    title: e.name, detail: e.winners.length ? `${e.date}, won by ${e.winners[0].name}` : e.date, to: `/leaderboard/${slug}`, weight: 1,
  })),
  leaderboard: leaderboard.weekly.slice(0, 10).map((m) => ({
    title: m.name, detail: `#${m.rank} this week, ${m.points} XP`, to: '/leaderboard', weight: m.points / top,
  })),
};
const SHARE = { team: 1.15, calendar: 1, programmes: 1.25, resources: 1.25, events: 1.7, leaderboard: 1 };

const at = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [+(C + r * Math.cos(a)).toFixed(1), +(C + r * Math.sin(a)).toFixed(1)];
};
const sweep = (r, from, to) => {
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${at(r, from)} A${r} ${r} 0 ${large} ${to > from ? 1 : 0} ${at(r, to)}`;
};

const ids = Object.keys(REGIONS);
const units = ids.reduce((sum, id) => sum + groups[id].length * SHARE[id], 0);
const pitch = (360 - GAP * ids.length) / units;

export const regions = [];
export const nodes = [];
let angle = (-groups.team.length * SHARE.team * pitch) / 2; // team is centred at the top
for (const id of ids) {
  const width = groups[id].length * SHARE[id] * pitch;
  const mid = angle + width / 2;
  const flip = mid > 95 && mid < 265; // keep lower labels upright
  regions.push({
    id,
    ...REGIONS[id],
    mid,
    band: sweep(BAND, angle, angle + width),
    labelPath: flip ? sweep(BAND + 34, angle + width + 12, angle - 12) : sweep(BAND + 20, angle - 12, angle + width + 12),
  });
  groups[id].forEach((item, i) => {
    const deg = angle + (i + 0.5) * SHARE[id] * pitch;
    const [x, y] = at(RING, deg);
    nodes.push({
      ...item, id: `${id}-${i}`, region: id, x, y,
      bar: [at(RING + 14, deg), at(RING + 14 + 34 * item.weight, deg)],
    });
  });
  angle += width + GAP;
}

// Wiring between regions. It shows that the club is one network, not a specific relationship.
const pick = (region, i) => {
  const list = nodes.filter((n) => n.region === region);
  return list[i % list.length];
};
const wire = [];
nodes.forEach((n) => {
  const i = Number(n.id.split('-')[1]);
  if (n.region === 'team') wire.push([n, pick('calendar', i * 3 + 1)], [n, pick('events', i)], [n, pick('leaderboard', i * 7 + 2)]);
  if (n.region === 'calendar') wire.push([n, pick('leaderboard', i * 3)], [n, pick('resources', i)]);
  if (n.region === 'programmes') wire.push([n, pick('team', i * 3)], [n, pick('leaderboard', i * 2 + 1)]);
  if (n.region === 'leaderboard') wire.push([n, pick('events', i)]);
});
export const links = wire.map(([a, b]) => {
  // Curves lean on the centre but stay clear of the mark in the middle.
  const c = (p, q) => (C + (p + q - 2 * C) * 0.16).toFixed(1);
  return { a: a.id, b: b.id, region: a.region, d: `M${a.x} ${a.y} Q${c(a.x, b.x)} ${c(a.y, b.y)} ${b.x} ${b.y}` };
});
