import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAccess } from '../../lib/access';
import { call } from '../../lib/supabase';

const field = 'mt-1 block min-h-13 w-full rounded-2xl border-2 border-ink bg-white px-4 font-normal';
const personOf = (p) => [p.name, p.branch, p.batch && `class of ${p.batch}`].filter(Boolean).join(', ');

/** Adds or changes the student's own post. */
const PostForm = ({ post, busy, onSave, onCancel }) => {
  const [form, setForm] = useState({ hasTeam: post?.hasTeam ?? false, skills: post?.skills ?? '', about: post?.about ?? '' });
  const submit = (e) => {
    e.preventDefault();
    onSave(form);
  };
  return (
    <form onSubmit={submit} className="mt-6 grid max-w-3xl gap-4">
      <fieldset className="flex flex-wrap gap-x-8 gap-y-1">
        <legend className="font-semibold">You are</legend>
        {[[false, 'Looking for a team'], [true, 'In a team that needs members']].map(([value, label]) => (
          <label key={label} className="flex min-h-11 items-center gap-3"><input type="radio" name="hasTeam" checked={form.hasTeam === value} onChange={() => setForm({ ...form, hasTeam: value })} className="h-5 w-5 accent-cobalt" /> {label}</label>
        ))}
      </fieldset>
      <label className="font-semibold">{form.hasTeam ? 'Skills you need' : 'Your skills'}<input required maxLength={120} placeholder="Python, web design, presenting" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className={field} /></label>
      <label className="font-semibold">Anything else <span className="font-normal">(optional)</span><textarea rows={2} maxLength={300} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className={`${field} py-3`} /></label>
      <p>Every signed-in student can see this with your name, branch and year. Your email is not shown.</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <button className="btn btn-dark" disabled={busy}>{post ? 'Save post' : 'Post'}</button>
        <button type="button" className="link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

/** Shares the student's email with the person who posted. */
const AskForm = ({ post, busy, onSend, onCancel }) => {
  const [note, setNote] = useState('');
  const submit = (e) => {
    e.preventDefault();
    onSend(note);
  };
  return (
    <form onSubmit={submit} className="mt-3 basis-full">
      <label className="font-semibold">Message to {post.name}<textarea required rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} py-3`} /></label>
      <p className="mt-2">They get this with your name and college email, so they can write to you. It cannot be taken back.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button className="btn btn-dark" disabled={busy || !note.trim()}>Send</button>
        <button type="button" className="link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

const Board = ({ event }) => {
  const [board, setBoard] = useState(null);
  const [failed, setFailed] = useState(null);
  const [writing, setWriting] = useState(false);
  const [asking, setAsking] = useState(null); // id of the post being answered
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const reload = useCallback(
    () => call('team_board', { p_event: event.id }).then((b) => { setBoard(b); setFailed(null); }, (e) => setFailed(e.message)),
    [event.id],
  );
  useEffect(() => { reload(); }, [reload]);

  const act = async (name, args, done) => {
    setBusy(true);
    setMessage(null);
    try {
      await call(name, args);
      setWriting(false);
      setAsking(null);
      setMessage(done);
    } catch (e) {
      setMessage(e.message);
    }
    await reload();
    setBusy(false);
  };
  const remove = (p) => window.confirm(p.mine ? 'Remove your post and the replies to it?' : `Remove the post by ${p.name}?`) && act('team_unpost', { p_id: p.id }, 'The post was removed.');

  if (!board) {
    return failed
      ? <div role="alert" className="mt-4"><p className="font-semibold">{failed}</p><button type="button" className="link" onClick={reload}>Try again</button></div>
      : <p role="status" className="mt-4 text-lg">Loading posts</p>;
  }
  const mine = board.posts.find((p) => p.mine);
  const others = board.posts.filter((p) => !p.mine);
  return (
    <>
      <p role="status" className="mt-4 font-semibold empty:hidden">{message}</p>
      {writing ? (
        <PostForm post={mine} busy={busy} onCancel={() => setWriting(false)} onSave={(f) => act('team_post', { p_event: event.id, p_has_team: f.hasTeam, p_skills: f.skills, p_about: f.about }, 'Your post is up.')} />
      ) : mine ? (
        <div className="mt-6 rounded-3xl bg-white p-5">
          <h3 className="h3">Your post</h3>
          <p className="mt-2 [overflow-wrap:anywhere]"><strong>{mine.hasTeam ? 'Your team needs' : 'You bring'}</strong> {mine.skills}</p>
          {mine.about && <p className="whitespace-pre-line [overflow-wrap:anywhere]">{mine.about}</p>}
          <div className="flex flex-wrap gap-x-6">
            <button type="button" className="link" onClick={() => { setMessage(null); setWriting(true); }}>Change</button>
            <button type="button" className="link" disabled={busy} onClick={() => remove(mine)}>Remove</button>
          </div>
          <h4 className="mt-4 font-semibold">{mine.replies.length ? 'Interested in teaming up' : 'Nobody has replied yet'}</h4>
          <ul>
            {mine.replies.map((r) => (
              <li key={r.email} className="border-b border-line py-3 last:border-0">
                <span className="block [overflow-wrap:anywhere]"><strong>{personOf(r)}</strong></span>
                <a href={`mailto:${r.email}`} className="underline underline-offset-4 [overflow-wrap:anywhere]">{r.email}</a>
                <span className="block whitespace-pre-line [overflow-wrap:anywhere]">{r.note}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : <button type="button" className="btn btn-dark mt-6" onClick={() => { setMessage(null); setWriting(true); }}>Post that you are looking</button>}

      {!others.length && <p className="mt-6 text-lg">{mine ? 'No other posts yet.' : 'No posts yet. Yours could be the first.'}</p>}
      <ul className="mt-6 empty:hidden">
        {others.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t-2 border-ink py-4">
            <div className="min-w-0 grow basis-60 [overflow-wrap:anywhere]">
              <p className="text-lg font-semibold">{p.handle ? <Link to={`/students/${p.handle}`} className="underline underline-offset-4">{personOf(p)}</Link> : personOf(p)}</p>
              <p><strong>{p.hasTeam ? 'Their team needs' : 'Looking for a team, brings'}</strong> {p.skills}</p>
              {p.about && <p className="whitespace-pre-line">{p.about}</p>}
            </div>
            {p.asked
              ? <p className="font-semibold">You replied. They can email you.</p>
              : asking !== p.id && <button type="button" className="btn btn-dark" aria-label={`Reply to ${p.name}`} onClick={() => { setMessage(null); setAsking(p.id); }}>Reply</button>}
            {board.canRemove && <button type="button" className="link" disabled={busy} aria-label={`Remove the post by ${p.name}`} onClick={() => remove(p)}>Remove</button>}
            {asking === p.id && !p.asked && <AskForm post={p} busy={busy} onCancel={() => setAsking(null)} onSend={(note) => act('team_reply', { p_id: p.id, p_note: note }, `Sent to ${p.name}.`)} />}
          </li>
        ))}
      </ul>
    </>
  );
};

/** Students looking for teammates for one event. Only signed-in students can see who. */
const TeamFinder = ({ event }) => {
  const { signedIn } = useAccess();
  const section = useRef(null);
  const { hash } = useLocation();
  // The event loads after the address was handled, so scroll here once this section exists.
  useEffect(() => { if (hash === '#team') section.current.scrollIntoView(); }, [hash]);
  return (
    <section ref={section} id="team" className="tile mt-3 bg-mint">
      <h2 className="h2">Find teammates</h2>
      <p className="mt-3 max-w-xl text-lg">Need a team, or one more person? Post here until registration closes. Everyone still has to register.</p>
      {signedIn ? <Board event={event} /> : <Link to="/profile" className="btn btn-dark mt-6">Sign in to see posts</Link>}
    </section>
  );
};

export default TeamFinder;
