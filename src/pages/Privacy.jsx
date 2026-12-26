import PageHeader from '../components/PageHeader';
import { CONTACTS } from '../lib/links';

/** Keep this in step with supabase/schema.sql, api/sync.js and the services the site uses. */
const UPDATED = '26 December 2026';

const SECTIONS = [
  {
    title: 'If you only visit',
    points: [
      'You can read the site without an account. It has no ads and no analytics.',
      'Vercel hosts the site and Cloudinary serves some of its photos. Like any web host, they receive your IP address and browser type.',
    ],
  },
  {
    title: 'What a student profile stores',
    points: [
      'From Google: your name, college email address, profile picture link and account ID. The site never sees your password, and cannot read your Gmail or Drive.',
      'From GitHub, if you connect it: your username, account ID, name, email address and profile picture link.',
      'From you: your branch, graduation year, a short bio and the projects you add.',
      'Counted by the site: your commits per day in those projects, and which skill tests you took, when, and your scores.',
      'For security, the sign-in service also records your IP address, browser type and sign-in times.',
    ],
  },
  {
    title: 'How it is used',
    points: [
      'Only to sign you in, check that you are from the college, and work out your milestones, level and profile strength.',
      'It is not sold, used for ads or used to train AI models.',
    ],
  },
  {
    title: 'Who can see it',
    points: [
      'Your profile is private until you turn on “Show my profile to everyone”.',
      'A public profile shows your name, branch, year, bio, GitHub username, projects, commit activity, best test scores and level to anyone on the internet. You can turn it off at any time.',
      'Your email address is never shown on your profile.',
      'The club members who run the site can see stored data when they need to maintain it.',
    ],
  },
  {
    title: 'Where it is kept',
    points: [
      'Profiles are stored with Supabase, on servers in Ireland. Vercel runs the part of the site that counts commits.',
      'Google and GitHub handle sign-in under their own privacy policies.',
      'Your browser stores a sign-in key so you stay signed in. Signing out removes it.',
    ],
  },
  {
    title: 'Deleting it',
    points: [
      'Your data is kept until you delete it. Choose “Delete my profile” at the bottom of your profile page. This removes your account, projects, badges and test scores straight away, and cannot be undone.',
      'Service logs may keep technical records for a short time after that.',
      'You can also remove SYNAPSE IIITM from the connected apps in your Google and GitHub account settings.',
    ],
  },
];

const Privacy = () => (
  <>
    <PageHeader title="Privacy policy" region="team">
      What this site stores about you, who can see it, and how to delete it.
    </PageHeader>
    <div className="wrap max-w-4xl space-y-12 py-16 md:py-24">
      <p className="text-muted">Last updated {UPDATED}</p>
      {SECTIONS.map((s) => (
        <section key={s.title}>
          <h2 className="h2">{s.title}</h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 text-lg">
            {s.points.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </section>
      ))}
      <section>
        <h2 className="h2">Questions</h2>
        <p className="mt-5 text-lg">To ask what is stored about you, or to have it corrected or deleted, write to:</p>
        <ul className="mt-3 text-lg">
          {CONTACTS.map((c) => (
            <li key={c.email} className="py-1">
              {c.name}, <a href={`mailto:${c.email}`} className="link break-all">{c.email}</a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  </>
);

export default Privacy;
