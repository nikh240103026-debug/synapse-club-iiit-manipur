import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { can } from '../../lib/access';
import { useAction, useLoad } from '../../lib/admin';
import { onDay } from '../../lib/dates';
import { call } from '../../lib/supabase';
import Thread from './Thread';
import { Dialog, Tag, Title, Waiting, dark, input } from './ui';

const EVERYONE = { all: { name: 'Every student', ids: null } };

/** Groups worth writing to, built from the student list. */
const groupsOf = (students, picked) => {
  const groups = {};
  const active = students.filter((s) => !s.suspended);
  const add = (key, name, test) => {
    const ids = active.filter(test).map((s) => s.id);
    if (ids.length) groups[key] = { name: `${name} (${ids.length})`, ids };
  };
  if (picked) groups.picked = { name: `The students you selected (${picked.length})`, ids: picked };
  groups.all = { name: `Every student (${active.length})`, ids: null };
  [...new Set(active.map((s) => s.batch).filter(Boolean))].sort().forEach((b) => add(`batch-${b}`, `Class of ${b}`, (s) => s.batch === b));
  [...new Set(active.map((s) => s.branch.toUpperCase()).filter(Boolean))].sort().forEach((b) => add(`branch-${b}`, b, (s) => s.branch.toUpperCase() === b));
  add('nogithub', 'Have not connected GitHub', (s) => !s.github);
  add('away', 'Not seen for 30 days', (s) => !s.seenAt || new Date() - new Date(s.seenAt) > 30 * 86400000);
  return groups;
};

const Compose = ({ groups, onSent, onClose }) => {
  const [to, setTo] = useState(Object.keys(groups)[0]);
  const [body, setBody] = useState('');
  const { busy, message, run } = useAction();
  const send = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Send this message to: ${groups[to].name}? It cannot be taken back.`)) return;
    let count;
    if (await run(async () => { count = await call('admin_send', { p_users: groups[to].ids, p_body: body }); })) onSent(count);
  };
  return (
    <Dialog title="New message" onClose={onClose}>
      <form onSubmit={send} className="space-y-4">
        <label className="block font-semibold">To
          <select value={to} onChange={(e) => setTo(e.target.value)} className={input}>{Object.entries(groups).map(([id, g]) => <option key={id} value={id}>{g.name}</option>)}</select>
        </label>
        <label className="block font-semibold">Message<textarea required maxLength={2000} rows={6} value={body} onChange={(e) => setBody(e.target.value)} className={input} /></label>
        <p className="text-muted">Each student gets it privately on their profile page, with your name and designation. They can reply. No email is sent.</p>
        {message && <p role="alert" className="font-semibold">{message}</p>}
        <button className={dark} disabled={busy || !body.trim()}>Send message</button>
      </form>
    </Dialog>
  );
};

const ComposeToGroup = ({ picked, ...props }) => {
  const { data, error, reload } = useLoad('admin_students');
  if (!data) return <Dialog title="New message" onClose={props.onClose}><Waiting error={error} retry={reload} /></Dialog>;
  return <Compose {...props} groups={groupsOf(data, picked)} />;
};

const Messages = ({ team }) => {
  const picked = useLocation().state?.to;
  const { data, error, reload } = useLoad('admin_threads');
  const [open, setOpen] = useState(null);
  const [writing, setWriting] = useState(Boolean(picked));
  const [sent, setSent] = useState(null);
  const done = (count) => {
    setWriting(false);
    setSent(`Sent to ${count} ${count === 1 ? 'student' : 'students'}.`);
    reload();
  };
  const person = data?.find((t) => t.id === open);
  const Writer = can(team, 'students.view') ? ComposeToGroup : Compose;
  return (
    <>
      <Title about="Private conversations between students and the team. Everyone with message access shares this inbox." actions={<button type="button" className={dark} onClick={() => { setSent(null); setWriting(true); }}>New message</button>}>Messages</Title>
      <p role="status" className="mb-4 font-semibold empty:hidden">{sent}</p>
      {writing && <Writer groups={EVERYONE} picked={picked} onSent={done} onClose={() => setWriting(false)} />}
      {!data ? <Waiting error={error} retry={reload} /> : (
        <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
          <ul className="max-h-[36rem] overflow-y-auto overscroll-contain">
            {!data.length && <li className="text-muted">No messages yet. Write to a student, or wait for one to write to you.</li>}
            {data.map((t) => (
              <li key={t.id} className="border-b border-line">
                <button type="button" aria-pressed={open === t.id} onClick={() => setOpen(t.id)} className={`block w-full rounded-xl px-3 py-3 text-left ${open === t.id ? 'bg-line' : 'hover:bg-surface'}`}>
                  <span className="flex items-baseline justify-between gap-3"><span className="truncate font-semibold">{t.name}</span><span className="shrink-0 text-sm text-muted">{onDay(t.at)}</span></span>
                  <span className="mt-0.5 flex items-center justify-between gap-3"><span className="truncate text-sm text-muted">{t.fromTeam ? 'Team: ' : ''}{t.last}</span>{t.unread > 0 && <Tag className="bg-cobalt text-white">{t.unread} new</Tag>}</span>
                </button>
              </li>
            ))}
          </ul>
          <section aria-label="Conversation">
            {person ? (
              <>
                <h2 className="h3 mb-1">{person.name}</h2>
                <p className="mb-4 text-muted">{person.email}{can(team, 'students.view') && <>, <Link to={`/admin/students/${person.id}`} className="underline underline-offset-4">open profile</Link></>}</p>
                <Thread key={person.id} id={person.id} name={person.name} onChange={reload} />
              </>
            ) : data.length > 0 && <p className="text-muted">Choose a conversation to read it.</p>}
          </section>
        </div>
      )}
    </>
  );
};

export default Messages;
