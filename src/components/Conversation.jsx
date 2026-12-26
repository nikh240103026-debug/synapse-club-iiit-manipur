import { useEffect, useRef, useState } from 'react';
import { atTime } from '../lib/dates';

/** Messages between a student and the team, with a box to write the next one. `mine` is the side reading it. */
const Conversation = ({ messages, mine, onSend, empty }) => {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const box = useRef(null);
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSend(body);
      setBody('');
      setError(null);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div>
      {messages.length ? (
        <ol ref={box} tabIndex={0} aria-label="Messages" className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto overscroll-contain rounded-3xl bg-surface p-4">
          {messages.map((m) => {
            const own = (mine === 'team') === m.fromTeam;
            return (
              <li key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-3 ${own ? 'self-end bg-ink text-white' : 'self-start bg-white'}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-1 text-sm ${own ? 'text-white/75' : 'text-muted'}`}>
                  {m.fromTeam && m.sender ? `${m.sender}, ` : ''}{atTime(m.at)}{own && m.readAt ? ', read' : ''}
                </p>
              </li>
            );
          })}
        </ol>
      ) : <p className="text-muted">{empty}</p>}
      <form onSubmit={send} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="min-w-0 grow basis-72 font-semibold">Message
          <textarea required maxLength={2000} rows={2} value={body} onChange={(e) => setBody(e.target.value)} className="mt-1 block w-full rounded-2xl border-2 border-edge bg-white px-4 py-3 font-normal text-ink" />
        </label>
        <button className="btn btn-main" disabled={busy || !body.trim()}>Send</button>
      </form>
      {error && <p role="alert" className="mt-3 font-semibold">{error}</p>}
    </div>
  );
};

export default Conversation;
