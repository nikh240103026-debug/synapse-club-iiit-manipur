import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useAction, useContent, useUnsaved } from '../../lib/admin';
import { SCHEMAS } from '../../lib/contentSchema';
import { atTime } from '../../lib/dates';
import { Field } from './Form';
import { Waiting, dark, plain } from './ui';

/** Edits a part and publishes it. `schema` can be a smaller piece of the part, such as the calendar settings. */
export const Draft = ({ part, schema, children }) => {
  // A draft belongs to the version it was started from, so it ends when another version goes live.
  const version = part.versions[0]?.version ?? 0;
  const [edit, setEdit] = useState(null);
  const [round, setRound] = useState(0);
  const draft = edit?.version === version ? edit.value : null;
  const { busy, message, run } = useAction();
  useUnsaved(draft !== null);
  const discard = () => { setEdit(null); setRound((r) => r + 1); };
  const publish = () => run(async () => {
    await part.publish(draft);
    return 'Published. Visitors see it the next time they open the site.';
  });
  return (
    <>
      <div key={`${version}-${round}`}><Field schema={schema} value={draft ?? part.value} onChange={(value) => setEdit({ version, value })} /></div>
      <div className="sticky bottom-0 z-10 mt-6 flex flex-wrap items-center gap-3 border-t border-line bg-paper py-4">
        <button type="button" className={dark} disabled={busy || !draft} onClick={publish}>{busy ? 'Publishing' : 'Publish changes'}</button>
        <button type="button" className={plain} disabled={busy || !draft} onClick={() => window.confirm('Discard your changes?') && discard()}>Discard</button>
        {children}
        <p role="status" className="basis-full font-semibold empty:hidden">{message}</p>
      </div>
    </>
  );
};

/** Earlier versions, each of which can be made live again. */
export const History = ({ part }) => {
  const { busy, message, run } = useAction();
  const restore = (value, question) => window.confirm(question) && run(async () => { await part.publish(value); return 'Restored.'; });
  return (
    <details className="mt-10 border-t border-line pt-4">
      <summary className="link">Version history</summary>
      <p role="status" className="font-semibold">{message}</p>
      {!part.versions.length && <p className="text-muted">Nothing has been published from this panel yet. The site shows its built-in version.</p>}
      <ul>
        {part.versions.map((v, i) => (
          <li key={v.version} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3">
            <span>Version {v.version}{i === 0 && ', live now'}{!v.value && ' (built-in)'}<span className="block text-sm text-muted">{v.by}, {atTime(v.at)}</span></span>
            {i > 0 && <button type="button" className={plain} disabled={busy} onClick={() => restore(v.value, `Make version ${v.version} live again?`)}>Restore</button>}
          </li>
        ))}
      </ul>
      {part.versions[0]?.value && <button type="button" className={`${plain} mt-4`} disabled={busy} onClick={() => restore(null, 'Go back to the version built into the site?')}>Use the built-in version</button>}
    </details>
  );
};

const Editor = ({ id }) => {
  const part = useContent(id);
  if (!part.ready) return <Waiting error={part.error} retry={part.reload} />;
  return (
    <>
      <Draft part={part} schema={SCHEMAS[id]}>
        <a href={SCHEMAS[id].page} target="_blank" rel="noopener" className="link">View the page <ExternalLink size={16} /></a>
      </Draft>
      <History part={part} />
    </>
  );
};

export default Editor;
