import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SignIn from '../components/student/SignIn';
import { useAccess } from '../lib/access';
import { CONTACTS } from '../lib/links';

const STEPS = [
  ['Sign in', 'Use your @iiitmanipur.ac.in Google account. That makes you a member, with no form and no approval.'],
  ['Fill in your profile', 'Add your branch and year. Your profile stays private unless you make it public.'],
  ['Take part', 'Come to a class or register for an event.'],
];

const PERKS = [
  ['Classes', 'See what is coming up, and your own attendance.', '/calendar', 'Open the calendar'],
  ['Events and hackathons', 'Register on the site, and find teammates for team events.', '/events', 'See events'],
  ['Skill tests', 'Test yourself and build your profile strength.', '/profile', 'Go to your profile'],
  ['Project showcase', 'Send in finished work. Once the team approves it, anyone can see it.', '/showcase', 'See the showcase'],
];

/** Any student can join at any time, and signing in is all it takes. */
const Join = () => {
  const { signedIn } = useAccess();
  const contact = CONTACTS[0];
  return (
    <>
      <PageHeader title={signedIn ? 'You are a member' : 'Join SYNAPSE'} region="leaderboard">
        <p>{signedIn ? 'You are signed in, so there is nothing else to do. Here is what you can use.' : 'Open to every IIIT Manipur student, any branch and any year. Join whenever you like.'}</p>
        <div className="mt-6">{signedIn ? <Link to="/profile" className="btn btn-dark">Open my profile</Link> : <SignIn />}</div>
      </PageHeader>

      <div className="wrap space-y-20 py-16 md:py-24">
        {!signedIn && (
          <section>
            <h2 className="h2">How to join</h2>
            <ol className="mt-8 grid gap-x-8 md:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="border-t-2 border-ink py-5">
                  <h3 className="h3">{i + 1}. {title}</h3>
                  <p className="mt-2 text-lg text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
        <section>
          <h2 className="h2">What members can do</h2>
          <ul className="mt-8 grid gap-x-8 sm:grid-cols-2">
            {PERKS.map(([title, text, to, label]) => (
              <li key={title} className="border-t border-line py-5">
                <h3 className="h3">{title}</h3>
                <p className="mt-2 text-lg text-muted">{text}</p>
                <Link to={to} className="link mt-2">{label} <ArrowRight size={18} /></Link>
              </li>
            ))}
          </ul>
        </section>
        {contact && (
          <section>
            <h2 className="h2">Questions?</h2>
            <p className="mt-3 text-lg">Write to {contact.name} at <a href={`mailto:${contact.email}`} className="underline underline-offset-4 [overflow-wrap:anywhere]">{contact.email}</a>.</p>
          </section>
        )}
      </div>
    </>
  );
};

export default Join;
