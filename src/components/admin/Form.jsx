import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import { upload, useAction } from '../../lib/admin';
import { blank } from '../../lib/contentSchema';
import { input, plain } from './ui';

let lastKey = 0;
const newKey = () => (lastKey += 1);
const icon = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl enabled:hover:bg-line disabled:opacity-30';

/** `onDone` gets the address of the uploaded file, or a list of them with `multiple`. */
const UploadButton = ({ accept, onDone, multiple = false }) => {
  const { busy, message, run } = useAction();
  const pick = (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    run(async () => {
      if (!multiple) {
        onDone(await upload(files[0]));
        return;
      }
      const done = [];
      try {
        for (const file of files) done.push(await upload(file));
      } catch (err) {
        throw new Error(`${done.length} of ${files.length} uploaded. ${err.message}`, { cause: err });
      } finally {
        if (done.length) onDone(done); // keep what was uploaded before a failure
      }
    });
  };
  return (
    <>
      <label className={`${plain} mt-2 cursor-pointer text-base focus-within:outline-3 focus-within:outline-ink hover:bg-line`}>
        <Upload size={17} /> {busy ? 'Uploading' : multiple ? 'Upload files' : 'Upload a file'}
        <input type="file" accept={accept} multiple={multiple} disabled={busy} onChange={pick} className="sr-only" />
      </label>
      {message && <span role="alert" className="ml-3">{message}</span>}
    </>
  );
};

const Item = ({ title, start, children, onMove, onRemove, first, last }) => (
  <li className="rounded-2xl border border-line bg-white">
    <details open={start}>
      <summary className="flex min-h-12 items-center px-4 py-2 font-semibold [overflow-wrap:anywhere]">{title}</summary>
      <div className="border-t border-line p-4">
        {children}
        <div className="mt-4 flex flex-wrap items-center gap-1">
          {onMove && (
            <>
              <button type="button" className={icon} disabled={first} aria-label={`Move ${title} up`} onClick={() => onMove(-1)}><ArrowUp size={18} /></button>
              <button type="button" className={icon} disabled={last} aria-label={`Move ${title} down`} onClick={() => onMove(1)}><ArrowDown size={18} /></button>
            </>
          )}
          <button type="button" className={`${plain} bg-transparent`} onClick={onRemove}><Trash2 size={17} /> Remove</button>
        </div>
      </div>
    </details>
  </li>
);

const ListField = ({ schema, value, onChange }) => {
  // Keys stay with their entries, so an open entry stays open when it moves.
  const [keys, setKeys] = useState(() => value.map(newKey));
  const [fresh, setFresh] = useState(null);
  const add = () => {
    const key = newKey();
    setKeys([...keys, key]);
    setFresh(key);
    onChange([...value, { ...blank(schema.item), ...(schema.newId && { id: schema.newId() }) }]);
  };
  const remove = (i) => {
    setKeys(keys.toSpliced(i, 1));
    onChange(value.toSpliced(i, 1));
  };
  const move = (i, by) => {
    const swap = (list) => list.with(i, list[i + by]).with(i + by, list[i]);
    setKeys(swap(keys));
    onChange(swap(value));
  };
  return (
    <section className="rounded-3xl bg-surface p-4 md:col-span-2">
      <h3 className="font-semibold">{schema.label} <span className="font-normal text-muted">({value.length})</span></h3>
      {schema.hint && <p className="text-sm text-muted">{schema.hint}</p>}
      <ul className="mt-3 space-y-2">
        {value.map((v, i) => {
          const name = v.name || v.title || v.label || v.action || v.value || `New ${schema.one}`;
          return (
            <Item
              key={keys[i]}
              title={schema.ranked ? `${name}, ${v.points ?? 0} XP` : v.published === false ? `${name} (hidden)` : name}
              start={keys[i] === fresh}
              first={i === 0}
              last={i === value.length - 1}
              onMove={schema.ranked ? null : (by) => move(i, by)}
              onRemove={() => remove(i)}
            >
              <Field schema={schema.item} value={v} onChange={(next) => onChange(value.with(i, next))} />
            </Item>
          );
        })}
      </ul>
      <button type="button" className={`${plain} mt-3 bg-line`} onClick={add}><Plus size={17} /> Add {schema.one}</button>
    </section>
  );
};

const MapField = ({ schema, value, onChange }) => {
  const [slug, setSlug] = useState('');
  const [fresh, setFresh] = useState(null);
  const clean = slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const taken = Object.hasOwn(value, clean);
  const add = () => {
    onChange({ ...value, [clean]: { ...blank(schema.item), name: slug.trim() } });
    setFresh(clean);
    setSlug('');
  };
  return (
    <section>
      <ul className="space-y-2">
        {Object.entries(value).map(([key, v]) => (
          <Item key={key} title={v.name || key} start={key === fresh} onRemove={() => onChange(Object.fromEntries(Object.entries(value).filter(([k]) => k !== key)))}>
            <p className="mb-4 text-muted">Address: /leaderboard/{key}</p>
            <Field schema={schema.item} value={v} onChange={(next) => onChange({ ...value, [key]: next })} />
          </Item>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="grow basis-64 font-semibold">Name of a new {schema.one}<input value={slug} maxLength={60} onChange={(e) => setSlug(e.target.value)} className={input} /></label>
        <button type="button" className={plain} disabled={!clean || taken} onClick={add}><Plus size={17} /> Add {schema.one}</button>
      </div>
      <p className="mt-2 text-sm text-muted">{taken ? 'There is already an event with this address.' : `To list a new event under past events, also add it in Leaderboard${clean ? ` with the event page “${clean}”` : ''}.`}</p>
    </section>
  );
};

const LinesField = ({ schema, value, onChange }) => {
  // Keeps blank lines while typing. Only filled lines are stored.
  const [text, setText] = useState(value.join('\n'));
  const set = (next) => {
    setText(next);
    onChange(next.split('\n').map((l) => l.trim()).filter(Boolean));
  };
  return (
    <div className="md:col-span-2">
      <label className="font-semibold">{schema.label} <span className="font-normal text-muted">one per line</span>
        <textarea rows={Math.min(10, Math.max(3, value.length + 1))} value={text} onChange={(e) => set(e.target.value)} className={input} />
      </label>
      {schema.hint && <p className="mt-1 text-sm text-muted">{schema.hint}</p>}
      {schema.upload && <UploadButton multiple accept={schema.upload} onDone={(urls) => set([...value, ...urls].join('\n'))} />}
    </div>
  );
};

/** One value of any type described in lib/contentSchema.js. */
export const Field = ({ schema, value, onChange }) => {
  const id = useId();
  if (schema.type === 'group') {
    return (
      <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
        {Object.entries(schema.fields).map(([key, field]) => {
          const inner = <Field key={key} schema={field} value={value?.[key] ?? blank(field)} onChange={(next) => onChange({ ...value, [key]: next })} />;
          return field.type === 'group' ? <fieldset key={key} className="rounded-3xl bg-surface p-4 md:col-span-2"><legend className="float-left mb-3 w-full font-semibold">{field.label}</legend><div className="clear-both">{inner}</div></fieldset> : inner;
        })}
      </div>
    );
  }
  if (schema.type === 'list') return <ListField schema={schema} value={value} onChange={onChange} />;
  if (schema.type === 'map') return <MapField schema={schema} value={value} onChange={onChange} />;
  if (schema.type === 'lines') return <LinesField schema={schema} value={value} onChange={onChange} />;
  if (schema.type === 'check') {
    return <label className="flex min-h-11 items-center gap-3 font-semibold md:col-span-2"><input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-cobalt" />{schema.label}</label>;
  }
  const props = { id, value: value ?? '', className: input, onChange: (e) => onChange(e.target.value), 'aria-describedby': schema.hint ? `${id}-hint` : undefined };
  return (
    <div className={schema.type === 'long' ? 'md:col-span-2' : ''}>
      <label htmlFor={id} className="font-semibold">{schema.label}{!schema.required && <span className="font-normal text-muted"> optional</span>}</label>
      {schema.type === 'long' ? <textarea rows={3} maxLength={schema.max} {...props} />
        : schema.type === 'select' ? <select {...props}>{Object.entries(schema.options).map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
          : schema.type === 'number' ? <input type="number" min={schema.min} max={schema.max} {...props} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
            : <input type={['date', 'month', 'time'].includes(schema.type) ? schema.type : 'text'} maxLength={schema.max} {...props} />}
      {schema.hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{schema.hint}</p>}
      {schema.upload && <UploadButton accept={schema.upload} onDone={onChange} />}
      {schema.upload?.startsWith('image') && value && <img src={value} alt="" className="mt-2 h-20 w-20 rounded-xl bg-line object-cover" />}
    </div>
  );
};
