# SYNAPSE website

The site of SYNAPSE, the AI-ML-DS club of IIIT Senapati, Manipur. Built with React, Vite and Tailwind CSS.

```
npm install
npm run dev       # local development
npm run lint
npm run build     # output in dist/, deployed by Netlify
```

## Updating content

Everything editable lives in `src/data`. Use `"#"` or `null` for links you don't have yet; the site hides them.

| File | What it controls |
| --- | --- |
| `announcements.json` | Broadcasts on the home page. `on` (YYYY-MM-DD) marks one as completed after that day. `priority` is `high`, `medium` or `low`. |
| `schedule.json` | Calendar, timeline and "next session". Dates are YYYY-MM-DD, times are 24-hour IST. Use one session per day. `calendarEnd` (YYYY-MM) is the last month visitors can browse to; raise it each year. `category` must match an id in `categories`. |
| `leaderboard.json` | Weekly and monthly rankings, and the past events list. A `winner` of `UPCOMING` marks a future event. |
| `hackathondata.json` | Event pages, keyed by the `slug` used in `leaderboard.json`. `images` must be public URLs. |
| `team.json` | Core team and past leadership. |
| `resources.json` | Session notes (add a `link` to make one downloadable) and external links. |

### Team photos

`image` is the full photo or poster in `public/team`. `portrait` is a square face crop (about 480 x 480) in `public/team/portraits`. Without a portrait, the member's initial is shown.

## How the visuals work

- `src/lib/connectome.js`: the circular map of the club. It is built from the data files, so new people, sessions and events appear by themselves.
- `src/lib/regions.js`: the colour of each section. The same colours are listed in `src/index.css`.
- `src/lib/mlp.js`: the network trained live in the home page lab. `src/lib/labCanvas.js` draws it.
- All motion respects the visitor's reduced-motion setting.
