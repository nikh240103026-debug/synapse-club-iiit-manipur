import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Download, MessageSquare, ShieldCheck } from 'lucide-react';
import { can, refreshAccess } from '../../lib/access';
import { ACCESS_LEVELS, saveCsv, useLoad } from '../../lib/admin';
import { onDay } from '../../lib/dates';
import { LEVELS, SKILLS, levelOf } from '../../lib/students';
import { mayManage } from '../../lib/teamRoles';
import LevelTag from '../student/LevelTag';
import MemberForm from './MemberForm';
import { Tag, Title, Waiting, dark, input, plain } from './ui';

const PAGE = 25;
const DAY = 86400000;
const seenWithin = (s, days) => s.seenAt && new Date() - new Date(s.seenAt) < days * DAY;
const STATUS = {
  active: ['Active in 7 days', (s) => seenWithin(s, 7)],
  away: ['Not seen for 30 days', (s) => !seenWithin(s, 30)],
  github: ['GitHub connected', (s) => s.github],
  nogithub: ['No GitHub yet', (s) => !s.github],
  public: ['Public profile', (s) => s.isPublic && !s.suspended],
  suspended: ['Suspended', (s) => s.suspended],
  team: ['Has a designation', (s) => s.designation],
};
const SORTS = {
  joined: ['Newest first', (a, b) => b.joinedAt.localeCompare(a.joinedAt)],
  seen: ['Last seen', (a, b) => (b.seenAt ?? '').localeCompare(a.seenAt ?? '')],
  strength: ['Strongest first', (a, b) => b.strength - a.strength],
  name: ['Name', (a, b) => a.name.localeCompare(b.name)],
};
const unique = (list) => [...new Set(list.filter(Boolean))].sort();

const Select = ({ label, value, onChange, children }) => (
  <label className="text-sm font-semibold">{label}<select value={value} onChange={(e) => onChange(e.target.value)} className={input}>{children}</select></label>
);

const exportRows = (rows) => saveCsv('synapse-students.csv', [
  ['Name', 'Email', 'Branch', 'Graduation year', 'Designation', 'Strength', 'Level', 'Milestones', 'Counted commits', 'Projects', 'GitHub',
    ...SKILLS.map((s) => `${s.name} test`), 'Public', 'Suspended', 'Joined', 'Last seen'],
  ...rows.map((s) => [s.name, s.email, s.branch, s.batch, s.designation, s.strength, levelOf(s.strength).name, s.milestones, s.counted, s.projects, s.github,
    ...SKILLS.map((k) => s.tests[k.id]), s.isPublic ? 'Yes' : 'No', s.suspended ? 'Yes' : 'No', onDay(s.joinedAt), onDay(s.seenAt)]),
]);

const Students = ({ team }) => {
  const { data, error, reload } = useLoad('admin_students');
  const [params, setParams] = useSearchParams();
  const [picked, setPicked] = useState(() => new Set());
  const [adding, setAdding] = useState(null); // students whose place on the team is being set
  const [message, setMessage] = useState(null);
  const navigate = useNavigate();
  if (!data) return <><Title>Students</Title><Waiting error={error} retry={reload} /></>;

  const get = (key) => params.get(key) ?? '';
  const set = (key, value) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    return next;
  }, { replace: true, preventScrollReset: true });

  const words = get('q').toLowerCase().split(/\s+/).filter(Boolean);
  const rows = data.filter((s) => {
    const text = `${s.name} ${s.email} ${s.github ?? ''} ${s.designation ?? ''}`.toLowerCase();
    return words.every((w) => text.includes(w))
      && (!get('level') || levelOf(s.strength).name === get('level'))
      && (!get('branch') || s.branch.toUpperCase() === get('branch'))
      && (!get('batch') || `${s.batch}` === get('batch'))
      && (STATUS[get('status')]?.[1](s) ?? true);
  }).sort((SORTS[get('sort')] ?? SORTS.joined)[1]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const page = Math.min(pages, Math.max(1, Number(get('page')) || 1));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const chosen = rows.filter((s) => picked.has(s.id));
  const pick = (ids, on) => setPicked((old) => {
    const next = new Set(old);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    return next;
  });
  const givesAccess = can(team, 'team');
  const open = (students) => { setMessage(null); setAdding(students); };
  const close = () => { setAdding(null); reload(); };
  const added = (text) => {
    setMessage(text);
    setPicked(new Set());
    close();
    refreshAccess(); // your own designation may have changed
  };
  const allPicked = rows.length > 0 && chosen.length === rows.length;

  return (
    <>
      <Title
        about={`${rows.length} of ${data.length} students`}
        actions={(
          <>
            {can(team, 'messages') && (
              <button type="button" className={dark} disabled={!chosen.length} onClick={() => navigate('/admin/messages', { state: { to: chosen.map((s) => s.id) } })}>
                <MessageSquare size={17} /> Message {chosen.length || 'selected'}
              </button>
            )}
            {givesAccess && (
              <button type="button" className={plain} disabled={!chosen.length} onClick={() => open(chosen)}>
                <ShieldCheck size={17} /> Add {chosen.length || 'selected'} to team
              </button>
            )}
            <button type="button" className={plain} disabled={!rows.length} onClick={() => exportRows(chosen.length ? chosen : rows)}>
              <Download size={17} /> Export {chosen.length || 'all'}
            </button>
          </>
        )}
      >
        Students
      </Title>
      <p role="status" className="mb-4 font-semibold empty:hidden">{message}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-[2fr_1fr_1fr_1fr_1.2fr_1.1fr]">
        <label className="col-span-2 text-sm font-semibold md:col-span-3 xl:col-span-1">Search
          <input type="search" placeholder="Name, email, GitHub or designation" value={get('q')} onChange={(e) => set('q', e.target.value)} className={input} />
        </label>
        <Select label="Level" value={get('level')} onChange={(v) => set('level', v)}><option value="">All</option>{LEVELS.map((l) => <option key={l.name}>{l.name}</option>)}</Select>
        <Select label="Branch" value={get('branch')} onChange={(v) => set('branch', v)}><option value="">All</option>{unique(data.map((s) => s.branch.toUpperCase())).map((b) => <option key={b}>{b}</option>)}</Select>
        <Select label="Year" value={get('batch')} onChange={(v) => set('batch', v)}><option value="">All</option>{unique(data.map((s) => s.batch)).map((b) => <option key={b}>{b}</option>)}</Select>
        <Select label="Status" value={get('status')} onChange={(v) => set('status', v)}><option value="">All</option>{Object.entries(STATUS).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}</Select>
        <Select label="Order" value={get('sort')} onChange={(v) => set('sort', v)}>{Object.entries(SORTS).map(([id, [name]]) => <option key={id} value={id === 'joined' ? '' : id}>{name}</option>)}</Select>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[46rem] text-left">
          <thead className="text-sm text-muted">
            <tr className="border-b border-edge">
              <th className="w-11"><label className="flex h-11 w-11 items-center justify-center"><input type="checkbox" aria-label={`Select all ${rows.length} students in this list`} checked={allPicked} onChange={(e) => pick(rows.map((s) => s.id), e.target.checked)} className="h-5 w-5 accent-cobalt" /></label></th>
              <th className="px-2 font-medium">Student</th><th className="px-2 font-medium">Branch, year</th><th className="px-2 font-medium">Level</th>
              <th className="px-2 text-right font-medium">Strength</th><th className="px-2 text-right font-medium">Commits</th><th className="px-2 font-medium">Last seen</th>{givesAccess && <th className="px-2 font-medium">Team</th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.id} className="border-b border-line hover:bg-surface">
                <td><label className="flex h-11 w-11 items-center justify-center"><input type="checkbox" aria-label={`Select ${s.name}`} checked={picked.has(s.id)} onChange={(e) => pick([s.id], e.target.checked)} className="h-5 w-5 accent-cobalt" /></label></td>
                <td className="max-w-72 px-2 py-3">
                  <Link to={`/admin/students/${s.id}`} className="block break-words font-semibold underline-offset-4 hover:underline">{s.name}</Link>
                  <span className="block truncate text-sm text-muted">{s.email}</span>
                  {(s.designation || s.suspended) && <span className="mt-1 flex flex-wrap gap-1">{s.designation && <Tag className="bg-sun">{s.designation}</Tag>}{s.designation && s.level > 0 && <Tag>{ACCESS_LEVELS[s.level].name}</Tag>}{s.suspended && <Tag className="bg-coral">Suspended</Tag>}</span>}
                </td>
                <td className="px-2">{[s.branch, s.batch].filter(Boolean).join(', ') || <span className="text-muted">Not given</span>}</td>
                <td className="px-2"><LevelTag strength={s.strength} className="text-sm" /></td>
                <td className="px-2 text-right font-semibold tabular-nums">{s.strength}</td>
                <td className="px-2 text-right tabular-nums">{s.counted}</td>
                <td className="whitespace-nowrap px-2">{onDay(s.seenAt)}</td>
                {givesAccess && (
                  <td className="whitespace-nowrap px-2">
                    {mayManage(team, s.email, s.level) && <button type="button" className="min-h-11 font-semibold underline underline-offset-4" aria-label={`${s.level === null ? 'Add' : 'Change access for'} ${s.name}${s.level === null ? ' to the team' : ''}`} onClick={() => open([s])}>{s.level === null ? 'Add to team' : 'Change access'}</button>}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="py-10 text-muted">No students match. Clear the search or choose “All” in the filters.</p>}
      </div>
      {pages > 1 && (
        <div className="mt-5 flex items-center gap-3">
          <button type="button" className={plain} disabled={page === 1} onClick={() => set('page', `${page - 1}`)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" className={plain} disabled={page === pages} onClick={() => set('page', `${page + 1}`)}>Next</button>
        </div>
      )}
      {adding && <MemberForm team={team} people={adding} onDone={added} onClose={close} />}
    </>
  );
};

export default Students;
