/**
 * The shape of every editable part of the site. The admin panel builds its forms from it, and
 * `problemIn` checks content both before it is published and before a visitor's browser uses it.
 */
const text = (label, more) => ({ type: 'text', label, required: true, max: 200, ...more });
const long = (label, more) => text(label, { type: 'long', max: 1500, ...more });
const link = (label, more) => ({ type: 'link', label, max: 600, ...more });
const image = (label, more) => link(label, { upload: 'image/jpeg,image/png,image/webp', ...more });
const number = (label, more) => ({ type: 'number', label, min: 0, max: 1e7, required: true, ...more });
const lines = (label, more) => ({ type: 'lines', label, ...more });
const list = (label, one, fields, more) => ({ type: 'list', label, one, item: { type: 'group', fields }, ...more });
const group = (label, fields) => ({ type: 'group', label, fields });

const PERSON = {
  name: text('Name'),
  role: text('Role', { required: false }),
  session: text('Session', { hint: 'Such as 2025–2026' }),
  portrait: image('Portrait', { hint: 'A square crop of the face' }),
  image: image('Full photo'),
  social: group('Links', { linkedin: link('LinkedIn'), github: link('GitHub') }),
};
const { session: _session, ...CORE } = PERSON;
const RANKING = { name: text('Name'), points: number('XP') };
const RANK_HINT = 'Ranks follow the points. Sorting happens when you publish.';

export const SCHEMAS = {
  announcements: {
    ...list('Announcements', 'announcement', {
      title: text('Title'),
      date: text('Date shown', { hint: 'Such as 31st Aug 2026' }),
      on: { type: 'date', label: 'Marked completed after' },
      priority: { type: 'select', label: 'Priority', options: { high: 'High', medium: 'Medium', low: 'Low' } },
      link: link('Link'),
    }),
    page: '/', about: 'System broadcasts on the home page.', newId: Date.now,
  },
  schedule: {
    ...group('Calendar', {
      calendarEnd: { type: 'month', label: 'Last month visitors can open', required: true },
      categories: list('Session types', 'type', { label: text('Name') }, { min: 1, newId: () => `type-${Date.now()}` }),
      sessions: list('Sessions', 'session', {
        date: { type: 'date', label: 'Date', required: true },
        start: { type: 'time', label: 'Starts', required: true },
        end: { type: 'time', label: 'Ends', required: true },
        title: text('Title'),
        category: text('Type'),
        track: text('Track', { max: 60 }),
      }, { min: 1 }),
    }),
    page: '/calendar', about: 'Sessions, the timeline and “next session”.',
  },
  leaderboard: {
    ...group('Leaderboard', {
      weekly: list('This week', 'member', RANKING, { min: 1, ranked: true, hint: RANK_HINT }),
      monthly: list('This month', 'member', RANKING, { ranked: true, hint: RANK_HINT }),
      contests: list('Past events list', 'event', {
        name: text('Name'), winner: text('Winner', { hint: 'Write UPCOMING for a future event' }), date: text('Date'),
        slug: text('Event page', { required: false, hint: 'The address of its page under Event pages' }),
      }),
    }),
    page: '/leaderboard', about: 'Weekly and monthly rankings, and the list of past events.',
  },
  events: {
    type: 'map', label: 'Event pages', one: 'event page', min: 1,
    item: group('Event', {
      name: text('Name'), date: text('Date'), location: text('Place', { hint: 'Offline is shown as “on campus”' }),
      participants: text('Participants', { hint: 'A number, or words such as 28 teams' }),
      winners: list('Winners', 'winner', { name: text('Name'), rank: number('Place', { min: 1 }), prize: text('Prize', { required: false, hint: 'Write PENDING if it is not decided' }) }),
      judges: lines('Jury'), prizes: lines('Bounties'),
      images: lines('Photos', { links: true, hint: 'These also appear on the photos page. Make sure the people in them agree.', upload: 'image/jpeg,image/png,image/webp' }),
    }),
    page: '/leaderboard?tab=past-winners', about: 'A page for each event, with winners, jury and photos.',
  },
  team: {
    ...group('Team page', {
      core: list('Core team', 'member', CORE, { min: 1 }),
      legacy: list('Past leadership', 'member', PERSON),
    }),
    page: '/team', about: 'The core team and past leadership. This does not change who can open this panel.',
  },
  programmes: {
    ...group('Programmes', {
      programmes: list('Programmes', 'programme', {
        published: { type: 'check', label: 'Show on the site' },
        name: text('Name'), tagline: text('Tagline'), description: long('Description'),
        link: link('Link'), action: text('Link text', { required: false }),
      }, { min: 1, newId: () => `programme-${Date.now()}`, some: ['published', 'Show at least one programme on the site.'] }),
      pointRules: list('Point rules', 'rule', {
        action: text('Action'), points: number('XP', { required: false, hint: 'Leave empty to hide the rule' }),
      }),
    }),
    page: '/programmes', about: 'Programmes and how points are earned.',
  },
  resources: {
    ...group('Resources', {
      sessionNotes: list('Session notes', 'note', {
        title: text('Title'), date: text('Date', { required: false }), fileType: text('File type', { required: false }), size: text('Size', { required: false }),
        link: link('File', { upload: 'application/pdf', hint: 'Notes without a file stay hidden' }),
      }, { newId: Date.now }),
      learning: list('External links', 'link', { title: text('Title'), type: text('Type'), link: link('Link', { required: true }) }, { newId: Date.now }),
      courses: list('Free courses', 'course', { title: text('Title'), by: text('By'), about: text('About'), link: link('Link', { required: true }) }),
      research: group('Research', {
        steps: list('Reading steps', 'step', { title: text('Title'), text: long('Text') }),
        stepsSource: group('Source of the steps', { title: text('Title'), link: link('Link', { required: true }) }),
        questions: lines('Research questions'),
        places: list('Where to follow new work', 'place', { title: text('Title'), about: text('About'), link: link('Link', { required: true }) }),
      }),
    }),
    page: '/resources', about: 'Session notes, courses, links and the research guide.',
  },
  skills: {
    ...group('Skill demand', {
      checked: text('Figures checked'),
      survey: group('Survey', { text: long('Description'), source: text('Source'), link: link('Link', { required: true }) }),
      stats: list('Headline figures', 'figure', { value: text('Figure'), label: text('What it means'), source: text('Source'), link: link('Link', { required: true }) }),
      skills: list('Skills', 'skill', {
        name: text('Name'), share: number('Share of job ads, %', { max: 100 }), proof: text('Prove it'), learn: text('Where to learn'), link: link('Link', { required: true }),
      }, { min: 1 }),
    }),
    page: '/resources#skills', about: 'What job ads ask for.',
  },
  projects: {
    ...group('Project ideas', {
      projects: list('Ideas', 'idea', {
        title: text('Title'), level: text('Level', { hint: 'Starter, or another level used below' }), build: long('What to build'), proof: long('What to show'),
        skills: lines('Skills'), start: text('Starting point'), link: link('Link', { required: true }),
      }, { min: 1 }),
      checklist: lines('Sharing checklist'),
    }),
    page: '/resources#projects', about: 'Project ideas by level.',
  },
  papers: {
    ...list('Paper shelf', 'paper', {
      title: text('Title'), authors: text('Authors'), year: number('Year', { min: 1900, max: 2100 }), topic: text('Topic'), why: long('Why it matters'),
      link: link('Link', { required: true }), award: text('Award', { required: false }),
    }, { min: 1 }),
    page: '/resources#papers', about: 'Papers worth reading, by topic.',
  },
  site: {
    ...group('Home page and contacts', {
      headline: text('Home headline', { max: 60 }), intro: long('Home introduction', { max: 300 }),
      teamYear: text('Current team year'),
      featuredEvent: text('Featured event', { required: false, hint: 'The address of an event page that has photos' }),
      contacts: list('Contacts', 'contact', { name: text('Name'), role: text('Role'), email: text('Email'), linkedin: link('LinkedIn') }, { min: 1 }),
      linkedin: link('Club LinkedIn', { required: true }), notes: link('Notes repository', { required: true }),
    }),
    page: '/', about: 'The home page headline, footer contacts and club links.',
  },
};

const FORMATS = {
  date: (v) => /^\d{4}-\d\d-\d\d$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.startsWith(v),
  month: (v) => /^\d{4}-(0\d|1[0-2])$/.test(v) && !v.endsWith('-00'),
  time: (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
};
/** Web addresses, pages of this site and #sections. Never javascript: or other schemes. */
const isLink = (v) => /^(https?:\/\/[^\s/]+\S*|\/(?!\/)\S*|#\S*)$/i.test(v);
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The first problem in a value as a sentence, or null when it is safe to show. */
const check = (schema, value, where) => {
  const name = [where, schema.label].filter(Boolean).join(', ');
  const all = (list, test) => {
    for (const [i, v] of list.entries()) {
      const problem = test(v, i);
      if (problem) return problem;
    }
    return null;
  };
  switch (schema.type) {
    case 'group':
      if (!isObject(value)) return `${name || 'This part'} is missing.`;
      return all(Object.entries(schema.fields), ([key, field]) => check(field, value[key], where));
    case 'list': {
      if (!Array.isArray(value)) return `${name} is missing.`;
      if (value.length < (schema.min ?? 0)) return `${name} needs at least one ${schema.one}.`;
      if (schema.some && !value.some((v) => v?.[schema.some[0]])) return schema.some[1];
      return all(value, (v, i) => check(schema.item, v, `${name}, ${v?.name || v?.title || `${schema.one} ${i + 1}`}`));
    }
    case 'map':
      if (!isObject(value)) return `${name} is missing.`;
      if (Object.keys(value).length < schema.min) return `${name} needs at least one ${schema.one}.`;
      return all(Object.entries(value), ([key, v]) => (/^[\w-]{1,60}$/.test(key) ? check({ ...schema.item, label: '' }, v, key) : `“${key}” cannot be used as an address.`));
    case 'lines':
      if (!Array.isArray(value)) return `${name} is missing.`;
      return all(value, (v) => (typeof v !== 'string' || !v || v.length > 600 || (schema.links && !isLink(v)) ? `${name} has a line that cannot be used.` : null));
    case 'check':
      return null;
    default:
  }
  if (value === null || value === undefined || value === '') return schema.required ? `${name} is empty.` : null;
  if (schema.type === 'number') {
    return typeof value === 'number' && value >= schema.min && value <= schema.max ? null : `${name} must be a number from ${schema.min} to ${schema.max}.`;
  }
  if (typeof value !== 'string' && typeof value !== 'number') return `${name} cannot be used.`;
  if (schema.type === 'link') return isLink(value) && `${value}`.length <= schema.max ? null : `${name} must start with https://, / or #.`;
  if (schema.type === 'select') return Object.hasOwn(schema.options, value) ? null : `${name} is not one of the choices.`;
  if (FORMATS[schema.type]) return FORMATS[schema.type](value) ? null : `${name} is not valid.`;
  return `${value}`.length <= schema.max ? null : `${name} is longer than ${schema.max} characters.`;
};

export const problemIn = (key, value) => {
  const problem = check(SCHEMAS[key], value, '');
  if (problem || key !== 'schedule') return problem;
  const days = new Set();
  const types = new Set(value.categories.map((c) => c.id));
  for (const s of value.sessions) {
    if (days.has(s.date)) return `There are two sessions on ${s.date}. The calendar shows one a day.`;
    if (s.end <= s.start) return `The session on ${s.date} ends before it starts.`;
    if (!types.has(s.category)) return `The session on ${s.date} uses a type that no longer exists.`;
    days.add(s.date);
  }
  return null;
};

/** An empty value to start a new entry from. */
export const blank = (schema) => {
  if (schema.type === 'group') return Object.fromEntries(Object.entries(schema.fields).map(([k, f]) => [k, blank(f)]));
  if (schema.type === 'list' || schema.type === 'lines') return [];
  if (schema.type === 'map') return {};
  if (schema.type === 'select') return Object.keys(schema.options)[0];
  if (schema.type === 'check') return false;
  if (schema.type === 'number') return null;
  return '';
};

/** Orders ranked lists by points and numbers them. */
export const tidy = (schema, value) => {
  if (schema.type === 'group' && value) return { ...value, ...Object.fromEntries(Object.entries(schema.fields).filter(([k]) => k in value).map(([k, f]) => [k, tidy(f, value[k])])) };
  if (!schema.ranked) return value;
  return value.toSorted((a, b) => b.points - a.points).map((v, i) => ({ change: 'old', ...v, rank: i + 1 }));
};
