import { useState } from 'react';
import { Github, Linkedin, Maximize2 } from 'lucide-react';
import Lightbox from '../components/Lightbox';
import PageHeader from '../components/PageHeader';
import ProfilePhoto from '../components/ProfilePhoto';
import { hasLink } from '../lib/links';
import { content } from '../lib/content';

const { team } = content;

const core = team.core.filter((m) => m.name !== '--');
const posters = core
  .filter((m) => m.image)
  .map((m) => ({ src: m.image, alt: `${m.name}, ${m.role}`, title: m.name, detail: m.role }));
const sessionsOf = [...new Set(team.legacy.map((m) => m.session))];

const NETWORKS = [
  { key: 'linkedin', label: 'LinkedIn', Icon: Linkedin },
  { key: 'github', label: 'GitHub', Icon: Github },
];

const Socials = ({ member }) => (
  <>
    {NETWORKS.map(
      (network) =>
        hasLink(member.social?.[network.key]) && (
          <a
            key={network.key}
            href={member.social[network.key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${member.name} on ${network.label}`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-cobalt hover:text-white"
          >
            <network.Icon size={19} />
          </a>
        ),
    )}
  </>
);

const Team = () => {
  const [open, setOpen] = useState(null);
  return (
    <>
      <PageHeader title="Core team" region="team">
        The minds, innovators, and leads behind the Artificial Intelligence Wing of IIIT Senapati, Manipur.
      </PageHeader>

      <section className="wrap py-16 md:py-24">
        <h2 className="h2">{content.site.teamYear}</h2>
        <ul className="mt-12 flex flex-wrap justify-center gap-x-[4%] gap-y-14">
          {core.map((m) => {
            const poster = posters.findIndex((p) => p.src === m.image);
            return (
              <li key={m.name} className="flex w-[48%] flex-col items-center text-center sm:w-[30%] lg:w-[16.8%]">
                {poster >= 0 ? (
                  <button type="button" onClick={() => setOpen(poster)} aria-label={`View ${m.name}’s photo`} className="group block w-full">
                    <ProfilePhoto member={m}>
                      <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-2 bg-cobalt py-3 text-sm font-semibold text-white transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                        <Maximize2 size={15} /> View photo
                      </span>
                    </ProfilePhoto>
                  </button>
                ) : (
                  <ProfilePhoto member={m} className="w-full" />
                )}
                <h3 className="h3 mt-5">{m.name}</h3>
                <p className="mt-1 text-muted">{m.role}</p>
                <div className="mt-1 flex"><Socials member={m} /></div>
              </li>
            );
          })}
        </ul>
      </section>

      {team.legacy.length > 0 && (
        <section id="legacy" className="px-2 sm:px-3">
          <div className="tile mx-auto max-w-[86rem] bg-surface">
            <h2 className="h2">Past leadership</h2>
            <p className="mt-4 max-w-xl text-muted">
              Honoring the founders and core members who shaped and guided SYNAPSE across previous academic sessions.
            </p>
            {sessionsOf.map((session) => (
              <div key={session} className="mt-14 grid gap-6 lg:grid-cols-[1fr_3fr]">
                <h3 className="h3">{session}</h3>
                <ul className="grid sm:grid-cols-2 sm:gap-x-12">
                  {team.legacy.filter((m) => m.session === session).map((m) => (
                    <li key={m.name} className="flex items-center gap-5 border-t border-line py-5">
                      <ProfilePhoto member={m} className="w-16 shrink-0" />
                      <div className="grow">
                        <p className="text-lg font-semibold">{m.name}</p>
                        <p className="text-muted">{m.role ?? 'Legacy member'}</p>
                      </div>
                      <Socials member={m} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
      {open !== null && <Lightbox items={posters} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
};

export default Team;
