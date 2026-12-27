# SYNAPSE website

The site of SYNAPSE, the AI-ML-DS club of IIIT Senapati, Manipur. Built with React, Vite and Tailwind CSS.

```
npm install
npm run dev       # local development
npm run lint
npm run build     # output in dist/, deployed by Vercel on every push to main
```

## Updating content

The easiest way is the admin panel at `/admin`: see [docs/ADMIN.md](docs/ADMIN.md). Once a part has been published there, that version is shown and its file below is only the fallback. To use the file again, open the part's version history and choose **Use the built-in version**.

The built-in content lives in `src/data`. Use `"#"` or `null` for links you don't have yet; the site hides them.

| File | What it controls |
| --- | --- |
| `announcements.json` | Broadcasts on the home page. `on` (YYYY-MM-DD) marks one as completed after that day. `priority` is `high`, `medium` or `low`. |
| `schedule.json` | Calendar, timeline and "next session". Dates are YYYY-MM-DD, times are 24-hour IST. Use one session per day. `calendarEnd` (YYYY-MM) is the last month visitors can browse to; raise it each year. `category` must match an id in `categories`. |
| `leaderboard.json` | Weekly and monthly rankings, and the past events list. A `winner` of `UPCOMING` marks a future event. |
| `hackathondata.json` | Event pages, keyed by the `slug` used in `leaderboard.json`. `images` must be public URLs. |
| `team.json` | Core team and past leadership. |
| `programmes.json` | The Programmes page. Entries with `published: false` are drafts and stay hidden. A point rule appears once `points` is a number. |
| `resources.json` | Session notes (add a `link` to make one downloadable), external links, free courses, and the research section. |
| `skills.json` | Skill demand figures, with sources. Update `survey`, `stats` and `checked` together, about every six months. |
| `projects.json` | Project ideas by level, and the sharing checklist. |
| `site.json` | Home headline, contacts, club links, current team year and the featured event. |
| `papers.json` | The paper shelf. A new `topic` adds a filter by itself. |

### Team photos

`image` is the full photo or poster in `public/team`. `portrait` is a square face crop (about 480 x 480) in `public/team/portraits`. Without a portrait, the member's initial is shown.

## Student profiles

College sign-in, GitHub milestones, skill tests and profile strength. They need a Supabase project and four environment variables: see [docs/STUDENT_PROFILES.md](docs/STUDENT_PROFILES.md).

## ML life cycle notes (`/mldlc`)

- `src/lib/lifecycle.js`: the 4 phases, 12 stages and 72 steps, with the preview texts.
- `src/data/lifecycle/<stage>.js`: the notes. Each step is a list of blocks (text, table, code, flow, demo...). `src/components/lifecycle/Notes.jsx` shows every kind of block.
- `src/data/lifecycle/code.json` and `rain.json`: code, printed output and results of the example project, produced by one run. Do not edit the outputs by hand.
- `public/files/rain`: the same project to download. Weather data by Open-Meteo.com (ERA5), CC BY 4.0.

## How the visuals work

- `src/lib/content.js`: loads what was published from the admin panel before the pages start, and falls back to the files. `src/lib/contentSchema.js` describes and checks every part.
- `src/lib/connectome.js`: the circular map of the club. It is built from the data files, so new people, sessions and events appear by themselves.
- `src/lib/regions.js`: the colour of each section. The same colours are listed in `src/index.css`.
- `src/lib/mlp.js`: the network trained live in the home page lab. `src/lib/labCanvas.js` draws it.
- All motion respects the visitor's reduced-motion setting.
