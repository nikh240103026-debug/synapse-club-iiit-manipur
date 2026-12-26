import { useEffect, useState } from 'react';
import { atTime } from '../../lib/dates';
import { call } from '../../lib/supabase';
import { Title, Waiting, input, plain } from './ui';

const PAGE = 50;

const Entries = ({ search }) => {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [more, setMore] = useState(false);
  const load = (before) => call('admin_log', { p_before: before, p_search: search }).then(
    (next) => { setRows((old) => (before ? [...old, ...next] : next)); setMore(next.length === PAGE); setError(null); },
    (e) => setError(e.message),
  );
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      call('admin_log', { p_before: null, p_search: search }).then(
        (next) => { if (current) { setRows(next); setMore(next.length === PAGE); } },
        (e) => { if (current) setError(e.message); },
      );
    }, search ? 300 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [search]);
  if (!rows) return <Waiting error={error} />;
  return (
    <>
      <ul className="mt-6">
        {rows.map((r) => (
          <li key={r.id} className="grid gap-x-6 border-t border-line py-3 md:grid-cols-[13rem_1fr]">
            <span className="text-muted">{atTime(r.at)}</span>
            <span className="min-w-0 break-words"><strong>{r.action}</strong>{r.target && `: ${r.target}`}<span className="block text-sm text-muted">{r.actor}{r.detail && `. ${r.detail}`}</span></span>
          </li>
        ))}
        {!rows.length && <li className="py-6 text-muted">{search ? 'Nothing matches that search.' : 'Nothing has been done yet.'}</li>}
      </ul>
      {error && <Waiting error={error} />}
      {more && <button type="button" className={`${plain} mt-4`} onClick={() => load(rows.at(-1).id)}>Show older</button>}
    </>
  );
};

const Log = () => {
  const [search, setSearch] = useState('');
  return (
    <>
      <Title about="Every change made from this panel. Nobody can edit or clear it here, including owners.">Activity log</Title>
      <label className="block max-w-md font-semibold">Search<input type="search" placeholder="Person, action or detail" value={search} onChange={(e) => setSearch(e.target.value)} className={input} /></label>
      <Entries key={search} search={search} />
    </>
  );
};

export default Log;
