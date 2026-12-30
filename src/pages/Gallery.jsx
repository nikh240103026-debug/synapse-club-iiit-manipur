import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Lightbox from '../components/Lightbox';
import PageHeader from '../components/PageHeader';
import { albums } from '../lib/gallery';
import { sized } from '../lib/images';

/** Photos from every event in one place. The viewer moves through all the photos shown. */
const Gallery = () => {
  const [only, setOnly] = useState('all');
  const [open, setOpen] = useState(null);
  const shown = albums.filter((a) => only === 'all' || a.slug === only);
  const photos = shown.flatMap((a) => a.images.map((src, i) => ({
    key: `${a.slug}-${i}`,
    src: sized(src, 1600),
    alt: `${a.name}, photo ${i + 1}`,
    title: a.name,
    detail: `${a.date}, photo ${i + 1} of ${a.images.length}`,
  })));
  return (
    <>
      <PageHeader title="Event photos" region="events">
        <p>Moments from our hackathons, workshops and meetups.</p>
      </PageHeader>
      <div className="wrap space-y-16 py-16 md:py-24">
        {!albums.length && <p className="text-lg">Photos appear here after our next event.</p>}
        {albums.length > 1 && (
          <div className="seg" role="group" aria-label="Show photos from">
            {[{ slug: 'all', name: 'All events' }, ...albums].map((a) => (
              <button key={a.slug} type="button" aria-pressed={only === a.slug} onClick={() => setOnly(a.slug)}>{a.name}</button>
            ))}
          </div>
        )}
        {shown.map((a) => (
          <section key={a.slug}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
              <div>
                <h2 className="h2 [overflow-wrap:anywhere]">{a.name}</h2>
                <p className="mt-2 text-muted">{a.date}, {a.images.length} {a.images.length === 1 ? 'photo' : 'photos'}</p>
              </div>
              <Link to={`/leaderboard/${a.slug}`} className="link">Winners and details <ArrowRight size={18} /></Link>
            </div>
            <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
              {a.images.map((src, i) => (
                <li key={`${src}${i}`}>
                  <button
                    type="button"
                    onClick={() => setOpen(photos.findIndex((p) => p.key === `${a.slug}-${i}`))}
                    aria-label={`Open photo ${i + 1} from ${a.name}`}
                    className="group block aspect-4/3 w-full overflow-hidden rounded-2xl bg-surface"
                  >
                    <img src={sized(src, 800)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {open !== null && <Lightbox items={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
};

export default Gallery;
