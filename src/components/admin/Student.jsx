import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Mail, ShieldCheck } from 'lucide-react';
import { can, refreshAccess } from '../../lib/access';
import { useAction, useLoad } from '../../lib/admin';
import { atTime, onDay } from '../../lib/dates';
import { PARTS, SKILLS } from '../../lib/students';
import { call } from '../../lib/supabase';
import { mayManage } from '../../lib/teamRoles';
import LevelTag from '../student/LevelTag';
import { Activity } from '../student/ProfileCard';
import MemberForm from './MemberForm';
import Thread from './Thread';
import { ClassList } from '../student/Attendance';
import { Bars, Dialog, Tag, Waiting, danger, dark, input, plain } from './ui';

const skillName = (id) => SKILLS.find((s) => s.id === id)?.name ?? id;
const DOTS = { account: 'bg-ink', project: 'bg-mint', commit: 'bg-mint', test: 'bg-sun', visit: 'bg-sky', team: 'bg-coral' };

const Work = ({ student, may, act }) => (
  <div className="grid gap-10 lg:grid-cols-2">
    <section>
      <h2 className="h3">Strength, {student.strength} of 100</h2>
      <dl className="mt-3">
        {PARTS.map((p) => <div key={p.id} className="flex justify-between gap-4 border-b border-line py-2"><dt>{p.name}</dt><dd className="font-semibold tabular-nums">{student.parts[p.id]} / {p.max}</dd></div>)}
      </dl>
      <h2 className="h3 mt-10">Projects</h2>
      {!student.projects.length && <p className="mt-2 text-muted">No projects yet.</p>}
      <ul className="mt-2">
        {student.projects.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3">
            <span className="min-w-0">
              <span className="block break-words font-semibold">{p.title}</span>
              <a href={`https://github.com/${p.repo}`} target="_blank" rel="noopener noreferrer" className="break-all text-sm underline underline-offset-4">{p.repo}</a>
              <span className="block text-sm text-muted">{p.counted} counted of {p.commits} commits, {p.milestones} of 5 milestones</span>
              {p.note && <span className="block text-sm font-semibold">{p.note}</span>}
            </span>
            {may && <button type="button" className={plain} onClick={() => act(`Remove ${p.title} and its counted commits from this student?`, 'admin_remove_project', { p_project: p.id })}>Remove</button>}
          </li>
        ))}
      </ul>
    </section>
    <section>
      <h2 className="h3">Skill tests</h2>
      {!student.attempts.length && <p className="mt-2 text-muted">No tests taken yet.</p>}
      <ul className="mt-2">
        {student.attempts.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3">
            <span>
              <span className="block font-semibold">{skillName(a.skill)}: {a.score === null ? 'not finished' : `${a.score}%`}</span>
              <span className="block text-sm text-muted">{atTime(a.startedAt)}{a.submittedAt && `, took ${Math.max(1, Math.round((new Date(a.submittedAt) - new Date(a.startedAt)) / 60000))} min`}</span>
            </span>
            {may && <button type="button" className={plain} onClick={() => act(`Remove this ${skillName(a.skill)} result? The student can take the test again straight away.`, 'admin_reset_test', { p_attempt: a.id })}>Reset</button>}
          </li>
        ))}
      </ul>
    </section>
  </div>
);

const Timeline = ({ student }) => (
  <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
    <section>
      <h2 className="h3">Everything, newest first</h2>
      <ol className="mt-3">
        {student.timeline.map((e) => (
          <li key={`${e.at}${e.kind}${e.text}`} className="flex gap-3 border-b border-line py-3">
            <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${DOTS[e.kind]}`} aria-hidden="true" />
            <span className="min-w-0"><span className="block break-words">{e.text}</span><span className="text-sm text-muted">{e.kind === 'commit' ? onDay(e.at) : atTime(e.at)}</span></span>
          </li>
        ))}
      </ol>
    </section>
    <div className="space-y-10">
      <section className="rounded-3xl bg-mint p-5"><Activity days={student.days} /></section>
      <section>
        <h2 className="h3 mb-3">Pages opened in 30 days</h2>
        <Bars rows={student.pages.map((p) => ({ label: p.page === '/' ? 'Home' : p.page, value: p.views }))} empty="None recorded." />
      </section>
    </div>
  </div>
);

const Edit = ({ student, reload }) => {
  const [form, setForm] = useState({ name: student.name, branch: student.branch, batch: student.batch ?? '', bio: student.bio, isPublic: student.isPublic });
  const { busy, message, run } = useAction();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await call('admin_save_student', { p_user: student.id, p_name: form.name, p_branch: form.branch, p_batch: form.batch ? Number(form.batch) : null, p_bio: form.bio, p_public: form.isPublic });
      await reload();
      return 'Details saved.';
    });
  };
  return (
    <form onSubmit={save} className="grid max-w-3xl gap-4 md:grid-cols-3">
      <label className="font-semibold">Name<input required maxLength={60} value={form.name} onChange={set('name')} className={input} /></label>
      <label className="font-semibold">Branch<input maxLength={40} value={form.branch} onChange={set('branch')} className={input} /></label>
      <label className="font-semibold">Graduation year<input type="number" min={2015} max={2100} value={form.batch} onChange={set('batch')} className={input} /></label>
      <label className="font-semibold md:col-span-3">Bio<textarea maxLength={200} rows={2} value={form.bio} onChange={set('bio')} className={input} /></label>
      <label className="flex items-start gap-3 md:col-span-3">
        <input type="checkbox" checked={form.isPublic} disabled={!student.isPublic} onChange={set('isPublic')} className="mt-1 h-5 w-5 accent-cobalt" />
        <span>Public profile. <span className="text-muted">You can hide a profile, but only the student can make it public.</span></span>
      </label>
      <div className="flex items-center gap-4 md:col-span-3"><button className={dark} disabled={busy}>Save details</button><p role="status">{message}</p></div>
    </form>
  );
};

const Notes = ({ student, reload, may }) => {
  const [body, setBody] = useState('');
  const { busy, message, run } = useAction();
  const add = (e) => {
    e.preventDefault();
    run(async () => {
      await call('admin_add_note', { p_user: student.id, p_body: body });
      setBody('');
      await reload();
    });
  };
  return (
    <div className="max-w-3xl">
      <p className="text-muted">Only the team sees notes. Students can ask what is stored about them, so keep notes factual.</p>
      {may && (
        <form onSubmit={add} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="grow basis-72 font-semibold">New note<textarea required maxLength={1000} rows={2} value={body} onChange={(e) => setBody(e.target.value)} className={input} /></label>
          <button className={dark} disabled={busy}>Add note</button>
        </form>
      )}
      <p role="status" className="mt-2">{message}</p>
      <ul className="mt-4">
        {student.notes.map((n) => (
          <li key={n.id} className="flex items-start justify-between gap-4 border-t border-line py-3">
            <span className="min-w-0"><span className="block whitespace-pre-wrap break-words">{n.body}</span><span className="text-sm text-muted">{n.author}, {atTime(n.at)}</span></span>
            {may && <button type="button" className={plain} disabled={busy} onClick={() => run(async () => { await call('admin_remove_note', { p_id: n.id }); await reload(); })}>Remove</button>}
          </li>
        ))}
      </ul>
    </div>
  );
};

const Account = ({ student, team, act, reload }) => {
  const [open, setOpen] = useState(null);
  const [text, setText] = useState('');
  const { busy, message, run } = useAction();
  const navigate = useNavigate();
  const close = () => { setOpen(null); setText(''); };
  const suspend = (e) => {
    e.preventDefault();
    run(async () => { await call('admin_suspend', { p_user: student.id, p_on: true, p_reason: text }); close(); await reload(); });
  };
  const remove = (e) => {
    e.preventDefault();
    run(async () => { await call('admin_delete_student', { p_user: student.id, p_email: text }); navigate('/admin/students', { replace: true }); });
  };
  return (
    <div className="max-w-3xl">
      <dl>
        {[['College email', student.email], ['Joined', atTime(student.joinedAt)], ['Last signed in', atTime(student.signedInAt)], ['Last seen', atTime(student.seenAt)],
          ['GitHub', student.github ?? 'Not connected'], ['GitHub last checked', atTime(student.syncedAt)], ['Profile', student.isPublic ? 'Public' : 'Private']].map(([k, v]) => (
            <div key={k} className="grid gap-x-4 border-b border-line py-2 sm:grid-cols-[13rem_1fr]"><dt className="text-muted">{k}</dt><dd className="break-all">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        {can(team, 'students.edit') && (
          <>
            <button type="button" className={plain} onClick={() => act('Sign this student out on every device? They can sign in again.', 'admin_sign_out', { p_user: student.id })}>Sign out everywhere</button>
            {student.suspendedAt
              ? <button type="button" className={dark} onClick={() => act('Restore this account?', 'admin_suspend', { p_user: student.id, p_on: false })}>Restore account</button>
              : <button type="button" className={danger} onClick={() => setOpen('suspend')}>Suspend account</button>}
          </>
        )}
        {can(team, 'students.delete') && <button type="button" className={danger} onClick={() => setOpen('delete')}>Delete account</button>}
      </div>
      {open === 'suspend' && (
        <Dialog title={`Suspend ${student.name}`} onClose={close}>
          <form onSubmit={suspend}>
            <p>They are signed out, cannot use their profile, and disappear from the public list. Nothing is deleted, and you can restore them later.</p>
            <label className="mt-4 block font-semibold">Reason, shown to the student<input required maxLength={200} value={text} onChange={(e) => setText(e.target.value)} className={input} /></label>
            {message && <p role="alert" className="mt-3 font-semibold">{message}</p>}
            <button className={`${danger} mt-5`} disabled={busy}>Suspend account</button>
          </form>
        </Dialog>
      )}
      {open === 'delete' && (
        <Dialog title={`Delete ${student.name}`} onClose={close}>
          <form onSubmit={remove}>
            <p>This removes their profile, projects, scores, messages and any designation. It cannot be undone. They could sign up again, so suspend the account instead if you want to keep them out.</p>
            <label className="mt-4 block font-semibold">Type {student.email} to confirm<input required autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} className={input} /></label>
            {message && <p role="alert" className="mt-3 font-semibold">{message}</p>}
            <button className={`${danger} mt-5`} disabled={busy || text.trim().toLowerCase() !== student.email.toLowerCase()}>Delete account</button>
          </form>
        </Dialog>
      )}
    </div>
  );
};

const Student = ({ team }) => {
  const { id } = useParams();
  const { data: student, error, reload } = useLoad('admin_student', { p_user: id });
  const [tab, setTab] = useState('work');
  const [adding, setAdding] = useState(false);
  const { message, run } = useAction();
  const back = <Link to="/admin/students" className="link"><ArrowLeft size={18} /> All students</Link>;
  if (!student) return <>{back}<Waiting error={error} retry={reload} /></>;

  const own = student.email.toLowerCase() === team.email;
  // The database refuses these changes too. This only avoids showing buttons that cannot work.
  const above = !own && (student.level ?? -1) >= team.level;
  const may = can(team, 'students.edit') && !own && !above;
  const act = (question, name, args) => window.confirm(question) && run(async () => { await call(name, args); await reload(); return 'Done.'; });
  const tabs = [
    ['work', 'Work'], ['activity', 'Activity'], ['attendance', 'Attendance'],
    may && ['edit', 'Edit details'],
    can(team, 'messages') && ['messages', 'Messages'],
    ['notes', `Notes${student.notes.length ? ` (${student.notes.length})` : ''}`],
    ['account', 'Account'],
  ].filter(Boolean);

  return (
    <>
      {back}
      <header className="mb-8 mt-2 flex flex-wrap items-end justify-between gap-6 rounded-3xl bg-ink p-6 text-white md:p-8">
        <div className="min-w-0">
          <p className="flex flex-wrap gap-2">
            <LevelTag strength={student.strength} className="text-sm" />
            {student.designation && <Tag className="bg-sun py-1 text-ink">{student.designation}</Tag>}
            {student.suspendedAt && <Tag className="bg-coral py-1 text-ink">Suspended</Tag>}
          </p>
          <h1 className="h2 mt-3 break-words">{student.name}</h1>
          <p className="mt-2 text-white/85">{[student.branch, student.batch && `Class of ${student.batch}`, `last seen ${onDay(student.seenAt)}`].filter(Boolean).join(', ')}</p>
          {student.bio && <p className="mt-2 max-w-xl break-words">{student.bio}</p>}
        </div>
        <div className="flex flex-wrap gap-x-6">
          <a href={`mailto:${student.email}`} className="link break-all"><Mail size={17} /> Email</a>
          {student.github && <a href={`https://github.com/${student.github}`} target="_blank" rel="noopener noreferrer" className="link">GitHub <ExternalLink size={16} /></a>}
          {student.isPublic && !student.suspendedAt && <Link to={`/students/${student.handle}`} className="link">Public page</Link>}
          {can(team, 'team') && mayManage(team, student.email, student.level) && <button type="button" className="link" onClick={() => setAdding(true)}><ShieldCheck size={17} /> {student.level === null ? 'Add to team' : 'Change access'}</button>}
        </div>
      </header>
      {adding && <MemberForm team={team} people={[student]} onClose={() => setAdding(false)} onDone={(text) => { setAdding(false); run(async () => { await reload(); refreshAccess(); return text; }); }} />}
      {student.suspendedAt && <p className="mb-6 rounded-2xl bg-coral px-5 py-3">Suspended on {onDay(student.suspendedAt)}: {student.suspendedReason}</p>}
      {own && <p className="mb-6 rounded-2xl bg-surface px-5 py-3">This is you. Change your details on <Link to="/profile" className="underline">your profile page</Link>.</p>}
      {above && <p className="mb-6 rounded-2xl bg-surface px-5 py-3">This person has the same or higher access than you, so you cannot change their account.</p>}
      <div className="seg mb-8" role="group" aria-label="Section">
        {tabs.map(([key, label]) => <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      <p role="status" className="mb-4 font-semibold empty:hidden">{message ?? error}</p>
      {tab === 'work' && <Work student={student} may={may} act={act} />}
      {tab === 'activity' && <Timeline student={student} />}
      {tab === 'attendance' && <div className="max-w-3xl"><ClassList classes={student.attendance ?? []} empty="No class has been marked for this student yet." /></div>}
      {tab === 'edit' && may && <Edit student={student} reload={reload} />}
      {tab === 'messages' && <div className="max-w-3xl"><Thread id={student.id} name={student.name} /></div>}
      {tab === 'notes' && <Notes student={student} reload={reload} may={can(team, 'students.edit')} />}
      {tab === 'account' && <Account student={student} team={own || above ? { ...team, access: [] } : team} act={act} reload={reload} />}
    </>
  );
};

export default Student;
