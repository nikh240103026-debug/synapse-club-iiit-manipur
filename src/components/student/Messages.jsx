import { useCallback, useEffect, useState } from 'react';
import { refreshAccess } from '../../lib/access';
import { call } from '../../lib/supabase';
import Conversation from '../Conversation';

/** The student's side of their conversation with the team. */
const Messages = () => {
  const [messages, setMessages] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => call('my_messages').then((m) => { setMessages(m); refreshAccess(); }, () => setFailed(true)), []);
  useEffect(() => { load(); }, [load]);
  if (failed && !messages) return null; // the rest of the profile still works
  return (
    <section className="tile">
      <h2 className="h2 mb-6">Messages</h2>
      {messages
        ? <div className="max-w-3xl"><Conversation messages={messages} mine="student" empty="No messages yet. Ask the SYNAPSE team anything." onSend={async (body) => { await call('send_message', { p_body: body }); await load(); }} /></div>
        : <p role="status">Loading messages</p>}
    </section>
  );
};

export default Messages;
