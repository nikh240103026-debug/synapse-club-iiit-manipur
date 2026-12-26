/** Profile levels, by strength out of 100. */
export const LEVELS = [
  { name: 'Explorer', from: 0, color: '#dedce9' },
  { name: 'Learner', from: 20, color: '#7cc8ff' },
  { name: 'Builder', from: 40, color: '#3ddba4' },
  { name: 'Skilled', from: 65, color: '#ffc93c' },
  { name: 'Advanced', from: 85, color: '#ff9fd6' },
];
export const levelOf = (strength) => LEVELS.findLast((l) => strength >= l.from);

/** Counted commits needed for each milestone. Keep in step with private.milestones in supabase/schema.sql. */
export const MILESTONES = [
  { badge: 'Spark', at: 5, focus: 'Plan it and set up the repository' },
  { badge: 'Pulse', at: 15, focus: 'Get a first version running' },
  { badge: 'Signal', at: 30, focus: 'Measure it against a simple baseline' },
  { badge: 'Circuit', at: 50, focus: 'Test it and fix where it fails' },
  { badge: 'Network', at: 75, focus: 'Ship it with a clear README' },
];

export const SKILLS = [
  { id: 'python', name: 'Python' },
  { id: 'sql', name: 'SQL' },
  { id: 'ml', name: 'Machine learning' },
  { id: 'dl', name: 'Deep learning' },
  { id: 'llm', name: 'LLMs and agents' },
];
export const PASS = 60;

export const PARTS = [
  { id: 'projects', name: 'Project milestones', max: 40, how: '4 points for each milestone, up to 10 milestones.' },
  { id: 'tests', name: 'Skill tests', max: 40, how: `Your best three tests. A test counts from ${PASS}%.` },
  { id: 'contributions', name: 'GitHub contributions', max: 20, how: '1 point for every 5 counted commits, up to 100.' },
];
