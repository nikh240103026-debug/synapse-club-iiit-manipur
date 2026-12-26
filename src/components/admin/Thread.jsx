import { useEffect } from 'react';
import { useLoad } from '../../lib/admin';
import { call } from '../../lib/supabase';
import Conversation from '../Conversation';
import { Waiting } from './ui';

/** The team's side of the conversation with one student. Opening it marks their messages as read. */
const Thread = ({ id, name, onChange }) => {
  const { data, error, reload } = useLoad('admin_thread', { p_user: id });
  useEffect(() => { if (data) onChange?.(); }, [data, onChange]);
  if (!data) return <Waiting error={error} retry={reload} />;
  const send = async (body) => {
    await call('admin_send', { p_users: [id], p_body: body });
    await reload();
  };
  return <Conversation messages={data} mine="team" empty={`No messages with ${name} yet.`} onSend={send} />;
};

export default Thread;
