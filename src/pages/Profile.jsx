import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Attendance from '../components/student/Attendance';
import MyEvents from '../components/student/MyEvents';
import Messages from '../components/student/Messages';
import Projects from '../components/student/Projects';
import { Strength } from '../components/student/ProfileCard';
import MyShowcase from '../components/student/MyShowcase';
import Settings from '../components/student/Settings';
import SignIn from '../components/student/SignIn';
import SkillTests from '../components/student/SkillTests';
import { refreshAccess, useAccess } from '../lib/access';
import { ACCESS_LEVELS } from '../lib/admin';
import { call, configured, supabase, syncGitHub } from '../lib/supabase';

const HOUR = 3600000;

/** Why a sign-in or a GitHub connection came back without success. */
const reasonFor = (params) => {
  const text = params.get('error_description');
  if (!text) return null;
  if (/database error|iiitmanipur/i.test(text)) return 'That account cannot join. Use your @iiitmanipur.ac.in Google account.';
  if (/already linked/i.test(text)) return 'That GitHub account is already connected to another profile.';
  return 'Sign-in did not finish. Please try again.';
};

const Dashboard = ({ student, reload }) => {
  const checked = useRef(false);
  const { team } = useAccess();
  const stale = student.github && student.projects.length > 0
    && (!student.syncedAt || new Date() - new Date(student.syncedAt) > HOUR);

  // Count new commits when the dashboard opens, at most once an hour.
  useEffect(() => {
    if (!stale || checked.current) return;
    checked.current = true;
    syncGitHub().then((r) => r.ok && reload());
  }, [stale, reload]);

  return (
    <div className="mx-auto max-w-[86rem] space-y-3 px-2 pt-2 sm:px-3">
      {team?.level > 0 && (
        <section className="tile flex flex-wrap items-center justify-between gap-5 bg-sun py-6">
          <p className="text-lg"><strong>{team.designation}</strong>, {ACCESS_LEVELS[team.level].name.toLowerCase()} access</p>
          <Link to="/admin" className="btn btn-dark">Open the admin panel</Link>
        </section>
      )}
      <Strength student={student} />
      <section className="tile bg-mint"><Projects student={student} onChange={reload} /></section>
      <MyShowcase name={student.name} />
      <section className="tile bg-sun"><SkillTests tests={student.tests} nextTest={student.nextTest} onChange={reload} /></section>
      <MyEvents />
      <Attendance />
      <Messages />
      <section className="tile"><Settings student={student} onChange={reload} /></section>
    </div>
  );
};

const Profile = () => {
  const [params] = useSearchParams();
  const [reason] = useState(() => reasonFor(params));
  const [userId, setUserId] = useState(configured ? undefined : null); // undefined: still checking
  const [student, setStudent] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!configured) return undefined;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (userId !== undefined) refreshAccess();
  }, [userId]);

  const reload = useCallback(async () => {
    try {
      setStudent(await call('my_dashboard'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    call('my_dashboard').then(setStudent, (e) => setError(e.message));
  }, [userId]);

  if (userId && student) {
    return (
      <>
        {(reason || error) && <p role="alert" className="wrap pt-4 text-lg font-semibold">{reason ?? error}</p>}
        <Dashboard key={userId} student={student} reload={reload} />
      </>
    );
  }
  if (userId === undefined || (userId && !error)) {
    return <p role="status" className="wrap min-h-[60vh] pt-16 text-lg">Loading your profile</p>;
  }
  return (
    <div className="mx-auto max-w-[86rem] px-2 pt-2 sm:px-3">
      <section className="tile flex min-h-[60vh] flex-col justify-end gap-8 bg-sun">
        <h1 className="h1 max-w-3xl">Your work, measured</h1>
        <p className="max-w-xl text-lg">Sign in to track your projects from GitHub, test your skills and build your profile strength.</p>
        {(reason || error) && <p role="alert" className="max-w-xl rounded-2xl bg-white px-5 py-3 font-semibold">{reason ?? error}</p>}
        <SignIn />
      </section>
    </div>
  );
};

export default Profile;
