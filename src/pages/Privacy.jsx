import PageHeader from '../components/PageHeader';
import { CONTACTS } from '../lib/links';

/** Keep this in step with supabase/schema.sql, api/sync.js and the services the site uses. */
const UPDATED = '30 December 2026';

const SECTIONS = [
  {
    title: 'If you only visit',
    points: [
      'You can read the site without an account. It has no ads, and it does not record which pages you open.',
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
      'While you are signed in: which pages of this site you open, how often and when. This is removed after 180 days.',
      'Events you register for, when you registered, and your team name if the event asks for one.',
      'Team finder posts you write, and replies you send to other students’ posts.',
      'Projects you send to the showcase, and the team’s decision on them.',
      'From the team: which club classes you attended or missed.',
      'Messages between you and the team, and notes the team keeps about your account.',
      'For security, the sign-in service also records your IP address, browser type and sign-in times.',
    ],
  },
  {
    title: 'How it is used',
    points: [
      'Only to sign you in, check that you are from the college, work out your milestones, level and profile strength, keep the class register, run events you register for, and show projects you send to the showcase.',
      'The team uses it to support students, answer messages and see how the site is used.',
      'It is not sold, used for ads or used to train AI models.',
    ],
  },
  {
    title: 'Who can see it',
    points: [
      'Your profile is private until you turn on “Show my profile to everyone”.',
      'A public profile shows your name, branch, year, bio, GitHub username, projects, commit activity, best test scores and level to anyone on the internet. You can turn it off at any time.',
      'Your email address, class attendance and event registrations are never shown on your public profile.',
      'SYNAPSE team members who have been given access can see what is stored about you, including your email, activity, attendance, event registrations and test results. They can correct your details, hide your profile, or suspend or delete your account.',
      'A team finder post shows your name, branch, year and what you wrote to every signed-in student. If you reply to a post, its author also gets your college email address and message.',
      'A showcase project the team approves is public: its name, description, links and the names you list under “Made by”. Ask your teammates first. You can remove it from your profile page.',
      'If the club gives you a designation, a public profile shows it.',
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
      'Your data is kept until you delete it. Choose “Delete my profile” at the bottom of your profile page. This removes your account, projects, badges, messages, attendance, event registrations, team finder posts, showcase projects and test scores straight away, and cannot be undone.',
      'The team’s activity log keeps a record of changes made to accounts, with the email address and the date, so that misuse can be traced.',
      'If your account is suspended, write to us to have it deleted.',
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
