import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { search } from '../lib/searchIndex';
import { isExternal } from '../lib/links';

const CommandPalette = ({ onClose }) => {
  const dialog = useRef(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const results = search(query);

  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  const open = (entry) => {
    if (!entry) return;
    onClose();
    if (isExternal(entry.to)) window.open(entry.to, '_blank', 'noopener');
    else navigate(entry.to);
  };

  const onKeyDown = (e) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move && results.length) {
      e.preventDefault();
      const next = (active + move + results.length) % results.length;
      setActive(next);
      document.getElementById(`result-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      open(results[active]);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Search the site"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="mt-[12vh] w-[min(40rem,calc(100vw-2rem))] rounded-3xl border border-edge bg-surface text-ink"
    >
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Search size={20} className="shrink-0 text-cobalt" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="results"
          aria-activedescendant={results.length ? `result-${active}` : undefined}
          aria-label="Search people, sessions, events and pages"
          placeholder="Search people, sessions, events"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-16 w-full bg-transparent text-lg outline-none placeholder:text-muted"
        />
        <button type="button" onClick={onClose} className="min-h-11 shrink-0 px-2 text-sm text-muted hover:text-ink">
          Close
        </button>
      </div>
      <ul id="results" role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto overscroll-contain p-2">
        {results.map((r, i) => (
          <li
            key={`${r.kind}-${r.title}-${r.detail}`}
            id={`result-${i}`}
            role="option"
            aria-selected={i === active}
            onPointerMove={() => setActive(i)}
            onClick={() => open(r)}
            className={`flex cursor-pointer items-baseline gap-4 rounded-2xl px-4 py-3 ${i === active ? 'bg-cobalt text-white' : ''}`}
          >
            <span className={`w-20 shrink-0 text-sm ${i === active ? '' : 'text-muted'}`}>{r.kind}</span>
            <span className="min-w-0 font-medium">
              {r.title}
              {r.detail && <span className={`block text-sm font-normal ${i === active ? '' : 'text-muted'}`}>{r.detail}</span>}
            </span>
          </li>
        ))}
        {!results.length && <li className="px-4 py-8 text-muted">Nothing matches “{query}”. Try a name, topic or event.</li>}
      </ul>
    </dialog>
  );
};

export default CommandPalette;
