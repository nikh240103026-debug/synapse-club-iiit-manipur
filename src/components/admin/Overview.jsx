import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { can } from '../../lib/access';
import { useLoad } from '../../lib/admin';
import { onDay } from '../../lib/dates';
import { LEVELS, levelOf } from '../../lib/students';
import { Bars, DayChart, Title, Waiting, plain } from './ui';

const CHARTS = [
  { title: 'Active students', field: 'active', unit: 'daily visits' },
  { title: 'New students', field: 'joined', unit: 'new students' },
  { title: 'Commits', field: 'commits', unit: 'commits' },
  { title: 'Skill tests', field: 'tests', unit: 'tests' },
];

const Stat = ({ label, value, note, to }) => {
  const body = (
    <>
      <span className="block text-muted">{label}</span>
      <span className="mt-1 block font-display text-4xl font-bold tabular-nums">{value.toLocaleString('en-IN')}</span>
      <span className="mt-1 block text-sm text-muted">{note}</span>
    </>
  );
  return <li>{to ? <Link to={to} className="block h-full rounded-3xl bg-surface p-5 hover:bg-line">{body}</Link> : <div className="h-full rounded-3xl bg-surface p-5">{body}</div>}</li>;
};

const countBy = (rows, nameOf) => {
  const counts = {};
  for (const r of rows) counts[nameOf(r)] = (counts[nameOf(r)] ?? 0) + 1;
  return counts;
};
const ranked = (counts) => Object.entries(counts).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 8);

const People = () => {
  const { data, error, reload } = useLoad('admin_students');
  if (!data) return <Waiting error={error} retry={reload} />;
  const levels = countBy(data, (s) => levelOf(s.strength).name);
  return (
    <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-3">
      <section>
        <h2 className="h3 mb-4">Profile levels</h2>
        <Bars rows={LEVELS.map((l) => ({ label: l.name, value: levels[l.name] ?? 0 }))} />
      </section>
      <section>
        <h2 className="h3 mb-4">Branches</h2>
        <Bars rows={ranked(countBy(data, (s) => s.branch.toUpperCase() || 'Not given'))} empty="No students yet." />
      </section>
      <section>
        <h2 className="h3 mb-2">Newest students</h2>
        <ul>
          {data.slice(0, 6).map((s) => (
            <li key={s.id} className="border-b border-line">
              <Link to={`/admin/students/${s.id}`} className="flex min-h-11 items-center justify-between gap-4 py-2 hover:underline">
                <span className="min-w-0 truncate font-semibold">{s.name}</span><span className="shrink-0 text-sm text-muted">{onDay(s.joinedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

const Overview = ({ team }) => {
  const { data, error, reload } = useLoad('admin_overview');
  if (!data) return <><Title>Overview</Title><Waiting error={error} retry={reload} /></>;
  const share = (n) => `${data.students ? Math.round((n / data.students) * 100) : 0}% of students`;
  const list = can(team, 'students.view') ? '/admin/students' : null;
  return (
    <>
      <Title actions={<button type="button" className={plain} onClick={reload}><RefreshCw size={17} /> Refresh</button>}>Overview</Title>
      {error && <div className="mb-4"><Waiting error={error} /></div>}
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Students" value={data.students} note={`${data.newThisWeek} new in 7 days`} to={list} />
        <Stat label="Active today" value={data.activeToday} note={`${data.activeThisWeek} in 7 days`} to={list && `${list}?status=active`} />
        <Stat label="GitHub connected" value={data.github} note={share(data.github)} to={list && `${list}?status=github`} />
        <Stat label="Public profiles" value={data.public} note={share(data.public)} to={list && `${list}?status=public`} />
        <Stat label="Projects" value={data.projects} note="Being tracked" />
        <Stat label="Suspended" value={data.suspended} note="Cannot use their account" to={list && `${list}?status=suspended`} />
        {data.showcase != null && <Stat label="Showcase to check" value={data.showcase} note="Waiting for a decision" to="/admin/showcase" />}
        {data.unread !== null && <Stat label="Waiting for a reply" value={data.unread} note="Unread conversations" to="/admin/messages" />}
      </ul>

      <h2 className="h3 mb-4 mt-12">Last 30 days</h2>
      <div className="grid gap-3 md:grid-cols-2">{CHARTS.map((c) => <DayChart key={c.field} days={data.days} {...c} />)}</div>
      <details className="mt-3">
        <summary className="link">Show as a table</summary>
        <div className="max-h-96 overflow-auto rounded-2xl border border-line">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-surface"><tr><th className="px-4 py-2">Day</th>{CHARTS.map((c) => <th key={c.field} className="px-4 py-2">{c.title}</th>)}</tr></thead>
            <tbody>{data.days.toReversed().map((d) => <tr key={d.day} className="border-t border-line"><td className="px-4 py-2">{onDay(d.day)}</td>{CHARTS.map((c) => <td key={c.field} className="px-4 py-2">{d[c.field]}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>

      {list && <People />}
      <section className="mt-12 max-w-2xl">
        <h2 className="h3 mb-1">Most opened pages</h2>
        <p className="mb-4 text-muted">Opened by signed-in students in the last 30 days. Visitors without an account are not recorded.</p>
        <Bars rows={data.pages.map((p) => ({ label: p.page === '/' ? 'Home' : p.page, value: p.views }))} empty="Nothing recorded yet." />
      </section>
    </>
  );
};

export default Overview;
