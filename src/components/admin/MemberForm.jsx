import { useEffect, useState } from 'react';
import { can } from '../../lib/access';
import { ACCESS, ACCESS_LEVELS, useAction, useLoad } from '../../lib/admin';
import { call } from '../../lib/supabase';
import { coreTeam, mayManage, onTeamPage } from '../../lib/teamRoles';
import { Dialog, Waiting, danger, dark, input } from './ui';

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What to start with: their present place on the team, or else their role on the Team page. */
const startFor = (members, email, name) => {
  const member = members.find((m) => same(m.email, email));
  if (member) return { member, designation: member.designation, level: member.level, access: member.access };
  return { member: null, designation: onTeamPage(name)?.role ?? '', level: 0, access: [] };
};

const Levels = ({ team, form, setForm, most = 4 }) => {
  // Below owner, people hand out only levels under their own and access they hold.
  const levels = ACCESS_LEVELS.map((l, i) => ({ ...l, i })).filter((l) => l.i <= most && (team.level === 4 || l.i < team.level));
  const toggle = (id) => (e) => setForm({ ...form, access: e.target.checked ? [...form.access, id] : form.access.filter((a) => a !== id) });
  return (
    <>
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
    </>
  );
};

/** Roles from the Team page, offered while typing a designation. */
const Roles = () => (
  <datalist id="team-roles">{coreTeam().map((m) => <option key={`${m.name}${m.role}`} value={m.role}>{m.name}</option>)}</datalist>
);
const Designation = (props) => <input required maxLength={60} list="team-roles" placeholder="Such as President or Content Lead" className={input} {...props} />;

/** Adds or changes one person. Without `person`, they are chosen by email or from the students. */
const One = ({ team, members, person, onDone }) => {
  const [students, setStudents] = useState([]);
  const [email, setEmail] = useState(person?.email ?? '');
  const [form, setForm] = useState(() => startFor(members, email, person?.name));
  const [typed, setTyped] = useState(false); // a designation typed by hand is not replaced
  const { busy, message, run } = useAction();
  const mayLook = !person && can(team, 'students.view');
  useEffect(() => {
    if (mayLook) call('admin_students').then(setStudents, () => {}); // typing an email still works without the list
  }, [mayLook]);

  const nameOf = (address, list) => person?.name ?? list.find((s) => same(s.email, address))?.name;
  const name = nameOf(email, students);
  const choose = (value) => {
    setEmail(value);
    const next = startFor(members, value, nameOf(value, students));
    if (next.member || form.member) {
      setForm(next);
      setTyped(false);
    } else if (!typed) setForm({ ...form, designation: next.designation });
  };
  const { member } = form;
  const allowed = mayManage(team, email, member?.level);
  const match = !member && onTeamPage(name);
  const submit = (e) => {
    e.preventDefault();
    if (form.level === 4 && member?.level !== 4 && !window.confirm(`Make ${email} an owner? They will be able to do everything, including removing you.`)) return;
    run(async () => {
      await call('admin_save_member', { p_email: email, p_designation: form.designation, p_level: form.level, p_access: form.access });
      onDone(`${form.designation} saved for ${name ?? email}.`);
    });
  };
  const remove = () => window.confirm(`Remove ${member.email} from the team? They keep their student profile.`) && run(async () => {
    await call('admin_remove_member', { p_email: member.email });
    onDone(`${member.email} removed from the team.`);
  });
  return (
    <form onSubmit={submit} className="space-y-5">
      {person ? <p className="break-all text-muted">{email}</p> : (
        <div>
          <label className="block font-semibold">Student or college email<input required type="email" list="team-students" autoComplete="off" pattern="[^@\s]+@[iI]{3}[tT][mM][aA][nN][iI][pP][uU][rR]\.[aA][cC]\.[iI][nN]" title="An @iiitmanipur.ac.in address" placeholder="Type a name or an email" value={email} onChange={(e) => choose(e.target.value)} className={input} /></label>
          <datalist id="team-students">{students.map((s) => <option key={s.id} value={s.email}>{s.name}</option>)}</datalist>
          {name && <p className="mt-1 font-semibold">{name}</p>}
        </div>
      )}
      {!person && member && <p role="status">Already on the team. {allowed ? 'Saving changes their designation and access.' : 'They have the same or higher access than you, so you cannot change it.'}</p>}
      <div>
        <label className="block font-semibold">Designation<Designation value={form.designation} onChange={(e) => { setTyped(true); setForm({ ...form, designation: e.target.value }); }} /></label>
        {match && form.designation === match.role && <p className="mt-1 text-sm text-muted">Filled in from {match.name} on the Team page. Check that this is the same person.</p>}
      </div>
      <Levels team={team} form={form} setForm={setForm} />
      <Roles />
      {message && <p role="alert" className="font-semibold">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button className={dark} disabled={busy || !allowed}>{member ? 'Save' : 'Add to team'}</button>
        {member && allowed && <button type="button" className={danger} disabled={busy} onClick={remove}>Remove from team</button>}
      </div>
    </form>
  );
};

/** Adds several students at one level. People already on the team are left as they are. */
const Several = ({ team, members, people, onDone }) => {
  const isMember = (p) => members.some((m) => same(m.email, p.email));
  const [rows, setRows] = useState(() => people.filter((p) => !isMember(p)).map((p) => ({ ...p, designation: onTeamPage(p.name)?.role ?? '' })));
  const [skipped] = useState(() => people.filter(isMember));
  const [form, setForm] = useState({ level: 0, access: [] });
  const { busy, message, run } = useAction();
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      let left = rows;
      for (const p of rows) {
        try {
          await call('admin_save_member', { p_email: p.email, p_designation: p.designation, p_level: form.level, p_access: form.access });
        } catch (err) {
          setRows(left); // those already added leave the form
          throw new Error(`${p.name} could not be added. ${err.message}`, { cause: err });
        }
        left = left.filter((r) => r !== p);
      }
      onDone(`${rows.length} ${rows.length === 1 ? 'person' : 'people'} added to the team.`);
    });
  };
  const left = skipped.length > 0 && <p>Already on the team, so not changed here: {skipped.map((p) => p.name).join(', ')}.</p>;
  if (!rows.length) return left;
  return (
    <form onSubmit={submit} className="space-y-5">
      {left}
      <fieldset>
        <legend className="font-semibold">Designations</legend>
        <p className="text-sm text-muted">Roles are filled in for names found on the Team page. Check each one.</p>
        {rows.map((p) => (
          <label key={p.email} className="mt-3 block"><strong>{p.name}</strong> <span className="break-all text-sm text-muted">{p.email}</span>
            <Designation value={p.designation} onChange={(e) => setRows(rows.map((r) => (r.email === p.email ? { ...r, designation: e.target.value } : r)))} />
          </label>
        ))}
      </fieldset>
      <Levels team={team} form={form} setForm={setForm} most={3} />
      <Roles />
      {message && <p role="alert" className="font-semibold">{message}</p>}
      <button className={dark} disabled={busy}>{busy ? 'Adding' : `Add ${rows.length} to team`}</button>
    </form>
  );
};

/** Gives people a designation and access. `people` is a list of { email, name }, or null to choose someone here. */
const MemberForm = ({ team, people, onDone, onClose }) => {
  const { data, error, reload } = useLoad('admin_team');
  const one = people?.length === 1 ? people[0] : null;
  return (
    <Dialog title={one ? one.name ?? one.email : people ? 'Add students to the team' : 'Add someone to the team'} onClose={onClose}>
      {!data ? <Waiting error={error} retry={reload} />
        : people && !one ? <Several team={team} members={data} people={people} onDone={onDone} />
          : <One team={team} members={data} person={one} onDone={onDone} />}
    </Dialog>
  );
};

export default MemberForm;
