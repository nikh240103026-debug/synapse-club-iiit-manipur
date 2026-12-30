import { sessions, formatDate } from './schedule';
import { GALLERY_NAV, JOIN_NAV, NAV, SHOWCASE_NAV, STUDENT_NAV, hasLink } from './links';
import { programmes, linkOf } from './programmes';
import { content } from './content';
import { LIFECYCLE, STAGES } from './lifecycle';

const { team, events, leaderboard, resources, skills, projects, papers } = content;

const entries = [
  ...NAV.map((p) => ({ kind: 'Page', title: p.label, detail: { [LIFECYCLE.to]: LIFECYCLE.title, '/events': 'Register for workshops and hackathons' }[p.to] ?? '', to: p.to })),
  { kind: 'Page', title: 'Join SYNAPSE', detail: 'Open to every IIIT Manipur student', to: JOIN_NAV.to, extra: 'member membership sign up register' },
  { kind: 'Page', title: 'Project showcase', detail: 'Finished work by students', to: SHOWCASE_NAV.to },
  { kind: 'Page', title: 'Event photos', detail: 'Gallery of hackathons and workshops', to: GALLERY_NAV.to },
  { kind: 'Page', title: STUDENT_NAV.label, detail: 'Profiles, levels and milestones', to: STUDENT_NAV.to },
  { kind: 'Page', title: 'My profile', detail: 'Projects, skill tests and strength', to: '/profile' },
  { kind: 'Page', title: 'Neural lab', detail: 'Train a network in your browser', to: '/#lab' },
  { kind: 'Page', title: 'Past event winners', detail: 'Hackathons and competitions', to: '/leaderboard?tab=past-winners' },
  ...programmes.map((p) => ({
    kind: 'Programme', title: p.name, detail: p.tagline, to: linkOf(p), extra: `${p.description} ${p.topics?.join(' ') ?? ''}`,
  })),
  ...Object.entries(events).map(([slug, e]) => ({
    kind: 'Event', title: e.name, detail: e.date, to: `/leaderboard/${slug}`,
    extra: e.winners.map((w) => w.name).join(' '),
  })),
  ...sessions.map((s) => ({
    kind: 'Session', title: s.title, detail: formatDate(s.date), to: `/calendar?session=${s.id}`, extra: s.track,
  })),
  ...team.core
    .filter((m) => m.name !== '--')
    .map((m) => ({ kind: 'Team', title: m.name, detail: m.role, to: '/team' })),
  ...team.legacy.map((m) => ({
    kind: 'Alumni', title: m.name, detail: [m.role, m.session].filter(Boolean).join(', '), to: '/team#legacy',
  })),
  ...leaderboard.weekly.map((m) => ({
    kind: 'Ranking', title: m.name, detail: `#${m.rank} this week, ${m.points} XP`, to: '/leaderboard',
  })),
  ...resources.learning
    .filter((r) => hasLink(r.link))
    .map((r) => ({ kind: 'Resource', title: r.title, detail: r.type, to: r.link })),
  ...STAGES.flatMap((s, i) => [
    { kind: 'Notes', title: s.name, detail: `ML life cycle, stage ${i + 1}`, to: s.to, extra: s.blurb },
    ...s.steps.map((step) => ({ kind: 'Notes', title: step.name, detail: `ML life cycle, ${s.name}`, to: step.to, extra: step.blurb })),
  ]),
  ...skills.skills.map((s) => ({ kind: 'Skill', title: s.name, detail: `In ${s.share}% of tech job ads`, to: '/resources#skills' })),
  ...projects.projects.map((p) => ({ kind: 'Project', title: p.title, detail: p.level, to: '/resources#projects', extra: p.skills.join(' ') })),
  ...papers.map((p) => ({ kind: 'Paper', title: p.title, detail: `${p.authors}, ${p.year}`, to: p.link, extra: `${p.topic} ${p.why}` })),
  ...resources.courses.map((c) => ({ kind: 'Course', title: c.title, detail: c.by, to: c.link, extra: c.about })),
].map((e) => ({ ...e, haystack: `${e.title} ${e.detail} ${e.kind} ${e.extra ?? ''}`.toLowerCase() }));

export const search = (query) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return entries.filter((e) => e.kind === 'Page');
  return entries
    .filter((e) => words.every((w) => e.haystack.includes(w)))
    .sort((a, b) => b.title.toLowerCase().startsWith(words[0]) - a.title.toLowerCase().startsWith(words[0]))
    .slice(0, 12);
};
