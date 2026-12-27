import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { can } from '../../lib/access';
import { saveCsv, useLoad } from '../../lib/admin';
import { classesFrom } from '../../lib/attendance';
import { formatDate, todayISO } from '../../lib/schedule';
import { Tag, Title, Waiting, input, plain } from './ui';

const SHOWN = 25;
const ORDERS = {
  name: ['Name', (a, b) => a.name.localeCompare(b.name)],
  low: ['Lowest first', (a, b) => (a.percent ?? 101) - (b.percent ?? 101)],
  high: ['Highest first', (a, b) => (b.percent ?? -1) - (a.percent ?? -1)],
};

const withTotals = (s) => {
  const marks = Object.values(s.days);
  const came = marks.filter(Boolean).length;
  return { ...s, came, total: marks.length, percent: marks.length ? Math.round((came / marks.length) * 100) : null };
};

const exportRegister = (students, registers) => {
  const classes = registers.toReversed();
  saveCsv('synapse-attendance.csv', [
    ['Name', 'Email', 'Branch', 'Graduation year', 'Attended', 'Classes counted', 'Percent', ...classes.map((c) => `${c.day} ${c.title}`)],
    ...students.map((s) => [s.name, s.email, s.branch, s.batch, s.came, s.total, s.percent,
      ...classes.map((c) => (c.day in s.days ? (s.days[c.day] ? 'Present' : 'Absent') : ''))]),
  ]);
};

/** Classes from the calendar with their registers, and how often each student came. */
const Attendance = ({ team }) => {
  const { data, error, reload } = useLoad('admin_attendance');
  const site = useLoad('site_content');
  const [order, setOrder] = useState('name');
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  if (!data || !site.data) return <><Title>Attendance</Title><Waiting error={error ?? site.error} retry={() => { reload(); site.reload(); }} /></>;

  const today = todayISO();
  const classes = classesFrom(site.data);
  const onCalendar = new Set(classes.map((c) => c.date));
  const registers = Object.fromEntries(data.registers.map((r) => [r.day, r]));
  const held = [
    ...classes.filter((c) => c.date <= today).map((c) => ({ day: c.date, title: c.title })),
    ...data.registers.filter((r) => !onCalendar.has(r.day)),
  ].sort((a, b) => b.day.localeCompare(a.day));
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const students = data.students.map(withTotals);
  const rows = students.filter((s) => words.every((w) => `${s.name} ${s.email}`.toLowerCase().includes(w))).sort(ORDERS[order][1]);

  return (
    <>
      <Title
        about="Choose a class to mark who came. Classes come from the calendar and can be marked from the day they are held."
        actions={<button type="button" className={plain} disabled={!data.registers.length} onClick={() => exportRegister(students, data.registers)}><Download size={17} /> Export</button>}
      >
        Attendance
      </Title>
      {!held.length && <p className="text-muted">No class has been held yet.</p>}
      <ul>
        {held.map((c) => {
          const r = registers[c.day];
          return (
            <li key={c.day} className="border-b border-line">
              <Link to={`/admin/attendance/${c.day}`} className="flex min-h-14 flex-wrap items-center gap-x-6 gap-y-1 py-3 hover:bg-surface">
                <span className="w-36 text-muted">{formatDate(c.day)}</span>
                <span className="min-w-0 grow basis-60 break-words font-semibold">{c.title}{!onCalendar.has(c.day) && <span className="font-normal text-muted"> (no longer on the calendar)</span>}</span>
                {r ? <Tag className="bg-mint">{r.present} of {r.total} present</Tag> : <Tag className="bg-sun">Not marked</Tag>}
              </Link>
            </li>
          );
        })}
      </ul>

      <h2 className="h3 mt-12">Students</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr]">
        <label className="text-sm font-semibold">Search<input type="search" placeholder="Name or email" value={query} onChange={(e) => setQuery(e.target.value)} className={input} /></label>
        <label className="text-sm font-semibold">Order<select value={order} onChange={(e) => setOrder(e.target.value)} className={input}>{Object.entries(ORDERS).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}</select></label>
      </div>
      <ul className="mt-4">
        {(all ? rows : rows.slice(0, SHOWN)).map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4 border-b border-line py-3">
            <span className="min-w-0">
              {can(team, 'students.view') ? <Link to={`/admin/students/${s.id}`} className="block break-words font-semibold underline-offset-4 hover:underline">{s.name}</Link> : <span className="block break-words font-semibold">{s.name}</span>}
              <span className="block truncate text-sm text-muted">{s.email}</span>
            </span>
            {s.total ? <span className="shrink-0 text-right tabular-nums"><strong>{s.percent}%</strong><span className="block text-sm text-muted">{s.came} of {s.total}</span></span> : <span className="shrink-0 text-muted">No classes yet</span>}
          </li>
        ))}
      </ul>
      {!rows.length && <p className="py-6 text-muted">{words.length ? 'No students match that search.' : 'No students have signed in yet.'}</p>}
      {rows.length > SHOWN && !all && <button type="button" className={`${plain} mt-4`} onClick={() => setAll(true)}>Show all {rows.length} students</button>}
    </>
  );
};

export default Attendance;
