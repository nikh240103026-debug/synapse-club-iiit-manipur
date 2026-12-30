import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { CalendarDays, ClipboardCheck, FolderKanban, LayoutDashboard, MessageSquare, PanelsTopLeft, ScrollText, ShieldCheck, Ticket, Users } from 'lucide-react';
import Attendance from '../components/admin/Attendance';
import Calendar from '../components/admin/Calendar';
import Content from '../components/admin/Content';
import Events, { EventDetail } from '../components/admin/Events';
import Log from '../components/admin/Log';
import Messages from '../components/admin/Messages';
import Overview from '../components/admin/Overview';
import Register from '../components/admin/Register';
import Showcase from '../components/admin/Showcase';
import Student from '../components/admin/Student';
import Students from '../components/admin/Students';
import Team from '../components/admin/Team';
import SignIn from '../components/student/SignIn';
import { can, refreshAccess, useAccess } from '../lib/access';
import { ACCESS_LEVELS } from '../lib/admin';

const SECTIONS = [
  { to: '/admin', end: true, label: 'Overview', Icon: LayoutDashboard },
  { to: '/admin/students', label: 'Students', Icon: Users, access: 'students.view' },
  { to: '/admin/messages', label: 'Messages', Icon: MessageSquare, access: 'messages' },
  { to: '/admin/calendar', label: 'Calendar', Icon: CalendarDays, access: 'calendar' },
  { to: '/admin/attendance', label: 'Attendance', Icon: ClipboardCheck, access: 'attendance' },
  { to: '/admin/events', label: 'Events', Icon: Ticket, access: 'events' },
  { to: '/admin/showcase', label: 'Showcase', Icon: FolderKanban, access: 'content' },
  { to: '/admin/content', label: 'Website', Icon: PanelsTopLeft, access: 'content' },
  { to: '/admin/team', label: 'Team and access', Icon: ShieldCheck, access: 'team' },
  { to: '/admin/log', label: 'Activity log', Icon: ScrollText, access: 'log' },
];

const Panel = ({ team }) => {
  const nav = useRef(null);
  const { pathname } = useLocation();
  // On phones the sections scroll sideways, so bring the open one into view.
  useEffect(() => {
    const open = nav.current.querySelector('[aria-current="page"]');
    if (open) nav.current.scrollLeft = open.offsetLeft - nav.current.offsetLeft - 16;
  }, [pathname]);
  const guard = (access, element) => (can(team, access) ? element : <Navigate to="/admin" replace />);
  return (
    <div className="wrap grid gap-x-10 gap-y-6 pb-20 pt-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 rounded-2xl bg-sun px-4 py-3 lg:mb-4 lg:block lg:rounded-3xl lg:p-5">
          <p className="font-semibold">{team.designation}</p>
          <p className="text-sm">{ACCESS_LEVELS[team.level].name} access</p>
        </div>
        <nav ref={nav} aria-label="Admin" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col">
          {SECTIONS.filter((s) => !s.access || can(team, s.access)).map((s) => (
            <NavLink key={s.to} to={s.to} end={s.end} className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-4 font-semibold transition-colors ${isActive ? 'bg-ink text-white' : 'hover:bg-surface'}`}>
              <s.Icon size={18} aria-hidden="true" /> {s.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <Routes>
          <Route index element={<Overview team={team} />} />
          <Route path="students" element={guard('students.view', <Students team={team} />)} />
          <Route path="students/:id" element={guard('students.view', <Student team={team} />)} />
          <Route path="messages" element={guard('messages', <Messages team={team} />)} />
          <Route path="calendar" element={guard('calendar', <Calendar team={team} />)} />
          <Route path="attendance" element={guard('attendance', <Attendance team={team} />)} />
          <Route path="attendance/:day" element={guard('attendance', <Register />)} />
          <Route path="events" element={guard('events', <Events />)} />
          <Route path="events/:id" element={guard('events', <EventDetail key={pathname} team={team} />)} />
          <Route path="showcase" element={guard('content', <Showcase team={team} />)} />
          <Route path="content/:id?" element={guard('content', <Content />)} />
          <Route path="team" element={guard('team', <Team team={team} />)} />
          <Route path="log" element={guard('log', <Log />)} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </div>
    </div>
  );
};

const Admin = () => {
  const { signedIn, team } = useAccess();
  const [checked, setChecked] = useState(false);
  useEffect(() => { refreshAccess().then(() => setChecked(true)); }, []);
  if (team?.level > 0) return <Panel team={team} />;
  if (!checked) return <p role="status" className="wrap min-h-[60vh] pt-16 text-lg">Checking your access</p>;
  return (
    <div className="wrap min-h-[60vh] pt-16">
      <h1 className="h2">{signedIn ? 'This page is for the SYNAPSE team' : 'Sign in to open the admin panel'}</h1>
      <div className="mt-6">
        {signedIn
          ? <><p className="mb-6 max-w-xl text-lg">Your account does not have admin access. An owner can give it to you.</p><Link to="/profile" className="btn btn-dark">Open my profile</Link></>
          : <SignIn />}
      </div>
    </div>
  );
};

export default Admin;
