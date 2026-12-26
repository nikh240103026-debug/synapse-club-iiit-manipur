import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { can, refreshAccess } from '../../lib/access';
import { ACCESS, ACCESS_LEVELS, useAction, useLoad } from '../../lib/admin';
import { onDay } from '../../lib/dates';
import { call } from '../../lib/supabase';
import { Dialog, Tag, Title, Waiting, danger, dark, input, plain } from './ui';

const Member = ({ team, member, onDone, onClose }) => {
  const [form, setForm] = useState(member ?? { email: '', designation: '', level: 0, access: [] });
  const { busy, message, run } = useAction();
  // Below owner, people hand out only levels under their own and access they hold.
  const levels = ACCESS_LEVELS.map((l, i) => ({ ...l, i })).filter((l) => team.level === 4 || l.i < team.level);
  const submit = (e) => {
    e.preventDefault();
    if (form.level === 4 && member?.level !== 4 && !window.confirm(`Make ${form.email} an owner? They will be able to do everything, including removing you.`)) return;
    run(async () => {
      await call('admin_save_member', { p_email: form.email, p_designation: form.designation, p_level: form.level, p_access: form.access });
      onDone(`${form.designation} saved for ${form.email}.`);
    });
  };
  const remove = () => window.confirm(`Remove ${member.email} from the team? They keep their student profile.`) && run(async () => {
    await call('admin_remove_member', { p_email: member.email });
    onDone(`${member.email} removed from the team.`);
  });
  const toggle = (id) => (e) => setForm({ ...form, access: e.target.checked ? [...form.access, id] : form.access.filter((a) => a !== id) });
  return (
    <Dialog title={member ? member.name ?? member.email : 'Add someone'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        {!member && <label className="block font-semibold">College email<input required type="email" pattern="[^@\s]+@iiitmanipur\.ac\.in" title="An @iiitmanipur.ac.in address" placeholder="name@iiitmanipur.ac.in" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} /></label>}
        <label className="block font-semibold">Designation<input required maxLength={60} placeholder="Such as President or Content Lead" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={input} /></label>
        <fieldset>
          <legend className="font-semibold">Level</legend>
          {levels.map((l) => (
            <label key={l.i} className="mt-2 flex items-start gap-3">
              <input type="radio" name="level" checked={form.level === l.i} onChange={() => setForm({ ...form, level: l.i, access: l.access.filter((a) => can(team, a)) })} className="mt-1 h-5 w-5 shrink-0 accent-cobalt" />
              <span><strong>{l.name}.</strong> {l.about}</span>
            </label>
          ))}
        </fieldset>
        {form.level > 0 && form.level < 4 && (
          <fieldset>
            <legend className="font-semibold">Access</legend>
            {Object.entries(ACCESS).filter(([id]) => can(team, id)).map(([id, label]) => (
              <label key={id} className="flex min-h-10 items-center gap-3"><input type="checkbox" checked={form.access.includes(id)} onChange={toggle(id)} className="h-5 w-5 shrink-0 accent-cobalt" /> {label}</label>
            ))}
          </fieldset>
        )}
        {message && <p role="alert" className="font-semibold">{message}</p>}
        <div className="flex flex-wrap gap-3">
          <button className={dark} disabled={busy}>Save</button>
          {member && <button type="button" className={danger} disabled={busy} onClick={remove}>Remove from team</button>}
        </div>
      </form>
    </Dialog>
  );
};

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
        actions={<button type="button" className={dark} onClick={() => setOpen({ member: null })}><Plus size={17} /> Add someone</button>}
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
              {(team.level === 4 || m.level < team.level) && <button type="button" className={plain} onClick={() => { setMessage(null); setOpen({ member: m }); }}>Change</button>}
            </li>
          ))}
        </ul>
      )}
      {open && <Member team={team} member={open.member} onDone={done} onClose={() => setOpen(null)} />}
    </>
  );
};

export default Team;
