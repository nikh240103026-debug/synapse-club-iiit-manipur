/**
 * Vercel function: counts a student's own commits in the projects they track.
 * Scores are written here with the secret key, so a student cannot change them from the browser.
 */
const { env } = process;
const url = env.SUPABASE_URL ?? env.VITE_SUPABASE_URL;
const PAGES = 5; // up to 500 commits per project

const reply = (status, message) => Response.json({ message }, { status });

const rpc = async (name, body) => {
  const res = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
};

/** The calendar day in India, as YYYY-MM-DD. */
const dayOf = (iso) => new Date(new Date(iso).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);

const readProject = async ({ id, repo, since }, { login, githubId }, seen) => {
  const days = {};
  const today = dayOf(new Date());
  for (let page = 1; page <= PAGES; page++) {
    const query = new URLSearchParams({ author: login, since: `${since}T00:00:00+05:30`, per_page: 100, page });
    const res = await fetch(`https://api.github.com/repos/${repo}/commits?${query}`, {
      headers: {
        accept: 'application/vnd.github+json',
        'user-agent': 'student-profile-sync',
        ...(env.GITHUB_TOKEN && { authorization: `Bearer ${env.GITHUB_TOKEN}` }),
      },
    });
    if (res.status === 404) return { id, note: 'Repository not found. It must be public.' };
    if (res.status === 409) return { id, note: null, days }; // empty repository
    if (!res.ok) return { id, note: 'GitHub could not be reached. Try again later.' };
    const commits = await res.json();
    for (const c of commits) {
      const day = dayOf(c.commit.committer.date);
      const own = String(c.author?.id) === githubId;
      // Skip merges, dates outside the project, and commits copied between tracked projects.
      if (!own || c.parents.length > 1 || day < since || day > today || seen.has(c.sha)) continue;
      seen.add(c.sha);
      days[day] = (days[day] ?? 0) + 1;
    }
    if (commits.length < 100) break;
  }
  return { id, note: null, days };
};

export async function POST(request) {
  if (!url || !env.SUPABASE_SECRET_KEY) return reply(503, 'Student profiles are not set up yet.');
  const authorization = request.headers.get('authorization');
  if (!authorization) return reply(401, 'Sign in first.');
  try {
    const who = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY, authorization },
    });
    if (!who.ok) return reply(401, 'Your session has ended. Sign in again.');
    const { id: p_user } = await who.json();
    const targets = await rpc('sync_targets', { p_user });
    if (targets.error) return reply(409, targets.error);
    const seen = new Set();
    const p_results = [];
    for (const project of targets.projects) p_results.push(await readProject(project, targets, seen));
    await rpc('save_sync', { p_user, p_results });
    return reply(200, 'Up to date.');
  } catch (error) {
    console.error(error);
    return reply(500, 'Could not update your progress. Try again later.');
  }
}
