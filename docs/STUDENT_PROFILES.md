# Student profiles: setup

Students sign in with their college Google account, connect GitHub, and build a profile from their commits and skill tests. Until the steps below are done, the site shows "Student sign-in opens soon".

Use a club-owned account for each service if you can, so access can be handed over each year. Never put a secret or key in the repository, a chat or an issue.

## 1. Create the database (Supabase)

1. Create a free project at https://supabase.com. Choose the Mumbai region.
2. Open **SQL Editor**, paste all of `supabase/schema.sql` and run it.
3. Do the same with `skill-questions.sql`. That file holds the answers, so it is kept outside this public repository. Ask a core member for it.
4. Open **Authentication, URL Configuration**:
   - Site URL: `https://synapse-club-iiit-manipur.vercel.app`
   - Redirect URL: `https://synapse-club-iiit-manipur.vercel.app/profile`
5. Open **Authentication, Sign In / Providers**: turn on **Allow manual linking** and turn off the **Email** provider.

Your callback address, needed in steps 2 and 3, is shown on the Google and GitHub provider pages. It looks like `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.

## 2. Google sign-in

1. In https://console.cloud.google.com/auth/overview create a project. If you use your college account and Google offers the **Internal** audience, choose it. Otherwise choose **External** and publish the app.
2. Create an OAuth client of type **Web application**.
   - Authorised JavaScript origin: `https://synapse-club-iiit-manipur.vercel.app`
   - Authorised redirect URI: the Supabase callback address
3. Copy the client ID and secret into the **Google** provider in Supabase and turn it on.

## 3. GitHub connection

1. In https://github.com/settings/developers create an **OAuth App**.
   - Homepage: `https://synapse-club-iiit-manipur.vercel.app`
   - Authorization callback URL: the Supabase callback address
2. Copy the client ID and secret into the **GitHub** provider in Supabase and turn it on.
3. In https://github.com/settings/personal-access-tokens create a fine-grained token with **Public repositories** access and no extra permissions. The server uses it to read commits. Note its expiry date: commit counting stops when it expires.

## 4. Vercel

In the project's **Settings, Environment Variables**, add the four names from `.env.example`. The Supabase URL and keys are under **Connect** and **API Keys** in Supabase. Then redeploy, because new variables only apply to new deployments.

## 5. Check it

1. Open `/profile` and sign in with a college account. A Gmail account must be refused.
2. Connect GitHub, add a public repository, push a commit, and press **Check GitHub now**.
3. Take one skill test.

## How scoring works

| Part | Points | Rule |
| --- | --- | --- |
| Project milestones | 40 | 4 for each milestone, up to 10. Milestones at 5, 15, 30, 50 and 75 counted commits. |
| Skill tests | 40 | Best three scores of 60% or more. |
| GitHub contributions | 20 | 1 for every 5 counted commits, up to 100. |

A commit counts if the connected GitHub account wrote it, it is on the default branch of a public repository, it is not a merge, and it is dated after the project was added. At most 5 commits a day count for each project.

Milestones measure activity, not quality. Skill tests are taken without supervision. Look at the work itself before using a level for selection or prizes.

To change the rules, edit `private.milestones` and `private.card` in `supabase/schema.sql`, run the file again, and update `src/lib/students.js` to match.

## Good to know

- New commits are counted when a student opens their dashboard (at most once an hour) or presses the button (at most once every five minutes). GitHub links a commit to an account by email, so the email in `git config user.email` must be added to the student's GitHub account.
- Profiles are private until the student ticks "Show my profile to everyone". Emails are never shown.
- Students can delete their profile and all its data themselves. The team can edit, suspend or delete accounts from the admin panel: see [ADMIN.md](ADMIN.md).
- Free Supabase projects pause after a period without use. Restore a paused project from its dashboard.
