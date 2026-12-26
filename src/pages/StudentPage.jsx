import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, Project, Strength, TestResults } from '../components/student/ProfileCard';
import { call, configured } from '../lib/supabase';

const Page = ({ handle }) => {
  const [state, setState] = useState(configured ? 'loading' : 'missing');
  const [student, setStudent] = useState(null);

  useEffect(() => {
    if (!configured) return;
    call('public_student', { p_handle: handle }).then(
      (s) => { setStudent(s); setState(s ? 'ready' : 'missing'); },
      () => setState('failed'),
    );
  }, [handle]);

  if (state !== 'ready') {
    return (
      <div className="wrap min-h-[60vh] pt-16">
        {state === 'loading' ? <p role="status" className="text-lg">Loading profile</p> : (
          <>
            <h1 className="h2">{state === 'missing' ? 'This profile is private or does not exist' : 'The profile could not be loaded'}</h1>
            <Link to="/students" className="btn btn-dark mt-6">See all students</Link>
          </>
        )}
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[86rem] space-y-3 px-2 pt-2 sm:px-3">
      <Strength student={student} />
      <section className="tile bg-mint">
        <h2 className="h2">Projects</h2>
        {student.projects.length ? (
          <>
            <ul className="mt-8 grid gap-3 lg:grid-cols-2">{student.projects.map((p) => <Project key={p.id} project={p} />)}</ul>
            <div className="mt-10"><Activity days={student.days} /></div>
          </>
        ) : <p className="mt-4 text-lg">No projects yet.</p>}
      </section>
      <section className="tile bg-sun">
        <h2 className="h2 mb-6">Skill tests</h2>
        <TestResults tests={student.tests} />
      </section>
    </div>
  );
};

const StudentPage = () => {
  const { handle } = useParams();
  return <Page key={handle} handle={handle} />;
};

export default StudentPage;
