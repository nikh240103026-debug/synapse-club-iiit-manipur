import { useLayoutEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

const control = 'flex h-12 w-12 items-center justify-center rounded-full border border-edge transition-colors hover:bg-ink hover:text-white';

/** Full-screen image viewer. items: [{ src, alt, title, detail }] */
const Lightbox = ({ items, index, onChange, onClose }) => {
  const dialog = useRef(null);
  const item = items[index];
  const go = (d) => onChange((index + d + items.length) % items.length);

  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={item.title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === dialog.current && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      className="max-h-none max-w-[calc(100vw-1rem)] rounded-3xl bg-white p-3 text-ink"
    >
      <img key={item.src} src={item.src} alt={item.alt} className="mx-auto max-h-[76dvh] w-auto max-w-full rounded-2xl object-contain" />
      <div className="mt-4 flex items-center justify-between gap-6">
        <p aria-live="polite">
          <span className="block font-semibold">{item.title}</span>
          <span className="text-muted">{item.detail}</span>
        </p>
        <div className="flex gap-2">
          {items.length > 1 && (
            <>
              <button type="button" className={control} onClick={() => go(-1)} aria-label="Previous"><ChevronLeft /></button>
              <button type="button" className={control} onClick={() => go(1)} aria-label="Next"><ChevronRight /></button>
            </>
          )}
          <button type="button" autoFocus className={control} onClick={onClose} aria-label="Close"><X /></button>
        </div>
      </div>
    </dialog>
  );
};

export default Lightbox;
