import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { loadAttendance } from '../../lib/access';
import { formatDate } from '../../lib/schedule';

/** Classes a student attended or missed, newest first. */
export const ClassList = ({ classes, empty }) => {
  const [all, setAll] = useState(false);
  if (!classes.length) return <p className="text-lg">{empty}</p>;
  const came = classes.filter((c) => c.present).length;
  return (
    <>
      <p className="text-lg"><strong>{came} of {classes.length} {classes.length === 1 ? 'class' : 'classes'}</strong> attended, {Math.round((came / classes.length) * 100)}%</p>
      <ul className="mt-4">
        {(all ? classes : classes.slice(0, 5)).map((c) => (
          <li key={c.day} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-ink/20 py-2">
            <Link to={`/calendar?session=${c.day}`} className="min-w-0 grow basis-60 py-1 underline-offset-4 hover:underline">
              <span className="block break-words font-semibold">{c.title}</span>
              <span className="block text-sm">{formatDate(c.day)}</span>
            </Link>
            <span className="flex items-center gap-1.5 font-semibold">
              {c.present ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />} {c.present ? 'Present' : 'Absent'}
            </span>
          </li>
        ))}
      </ul>
      {classes.length > 5 && !all && <button type="button" className="link" onClick={() => setAll(true)}>Show all {classes.length} classes</button>}
    </>
  );
};

/** The student's own record. Only they and the team can see it. */
const Attendance = () => {
  const [classes, setClasses] = useState(null);
  useEffect(() => { loadAttendance().then(setClasses); }, []);
  if (!classes) return null;
  return (
    <section className="tile bg-coral">
      <h2 className="h2 mb-6">Attendance</h2>
      <ClassList classes={classes} empty="Your classes appear here once the team marks attendance." />
    </section>
  );
};

export default Attendance;
