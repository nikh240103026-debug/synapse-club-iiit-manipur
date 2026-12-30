import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { can, refreshAccess } from '../../lib/access';
import { ACCESS, ACCESS_LEVELS, useLoad } from '../../lib/admin';
import { onDay } from '../../lib/dates';
import { mayManage } from '../../lib/teamRoles';
import MemberForm from './MemberForm';
import { Tag, Title, Waiting, dark, plain } from './ui';

const Team = ({ team }) => {
  const { data, error, reload } = useLoad('admin_team');
  const [open, setOpen] = useState(null);
  const [message, setMessage] = useState(null);
  const done = async (text) => {
    setOpen(null);
    setMessage(text);
    await reload();
    refreshAccess(); // your own designation may have changed
  };
  return (
    <>
      <Title
        about="Give people a designation, a level and access to parts of this panel. It works from their next page load, and you can add someone before they first sign in."
        actions={<button type="button" className={dark} onClick={() => setOpen({ people: null })}><Plus size={17} /> Add someone</button>}
      >
        Team and access
      </Title>
      <p role="status" className="mb-4 font-semibold empty:hidden">{message}</p>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <ul>
          {data.map((m) => (
            <li key={m.email} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-4">
              <div className="min-w-0 grow basis-72">
                <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {m.id && can(team, 'students.view') ? <Link to={`/admin/students/${m.id}`} className="hover:underline">{m.name}</Link> : m.name ?? m.email} <Tag className="bg-sun">{m.designation}</Tag>
                </p>
                <p className="text-muted"><span className="break-all">{m.email}</span>{m.email === team.email && ' (you)'}, {m.seenAt ? `last seen ${onDay(m.seenAt)}` : 'has not signed in yet'}</p>
              </div>
              <div className="grow basis-60">
                <p className="font-semibold">{ACCESS_LEVELS[m.level].name}</p>
                <p className="text-sm text-muted">{m.level === 4 ? 'Everything' : m.access.map((a) => ACCESS[a]).join('. ') || 'No access to this panel'}</p>
              </div>
              {mayManage(team, m.email, m.level) && <button type="button" className={plain} onClick={() => { setMessage(null); setOpen({ people: [m] }); }}>Change</button>}
            </li>
          ))}
        </ul>
      )}
      {open && <MemberForm team={team} people={open.people} onDone={done} onClose={() => setOpen(null)} />}
    </>
  );
};

export default Team;
