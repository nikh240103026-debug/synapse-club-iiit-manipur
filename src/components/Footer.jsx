import { Link } from 'react-router-dom';
import { Github, Linkedin, Mail } from 'lucide-react';
import Logo from './Logo';
import { CONTACTS, LINKEDIN_URL, NAV, NOTES_URL, STUDENT_NAV } from '../lib/links';

const row = 'inline-flex min-h-11 items-center gap-2 text-white/80 transition-colors hover:text-sun';

const Footer = () => (
  <div className="px-2 pb-2 pt-4 sm:px-3 sm:pb-3">
  <footer className="relative mx-auto max-w-[86rem] overflow-hidden rounded-[2rem] bg-ink text-white">
    <Logo className="pointer-events-none absolute -right-24 -top-28 h-[34rem] w-[34rem] text-cobalt opacity-45" />
    <div className="wrap relative grid gap-12 py-16 md:grid-cols-[2fr_1fr_1.4fr] md:py-20">
      <div>
        <p className="h1 text-[clamp(2.5rem,4.6vw,4.25rem)]">Let’s evolve&nbsp;:)</p>
        <p className="mt-4 max-w-sm text-white/80">
          SYNAPSE is the Artificial Intelligence Wing of Indian Institute of Information Technology Senapati, Manipur.
        </p>
      </div>
      <nav aria-label="Footer">
        <h2 className="h3 mb-2">Explore</h2>
        <ul>
          {[...NAV, STUDENT_NAV].map((item) => (
            <li key={item.to}>
              <Link to={item.to} className={row}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <div>
        <h2 className="h3 mb-2">Contact</h2>
        <ul>
          {CONTACTS.map((p) => (
            <li key={p.email} className="mb-4">
              <p><span className="font-semibold">{p.name}</span>, <span className="text-white/80">{p.role}</span></p>
              <a href={`mailto:${p.email}`} className={`${row} break-all`}>
                <Mail size={18} className="shrink-0" /> {p.email}
              </a>
              <br />
              <a href={p.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on LinkedIn`} className={row}>
                <Linkedin size={18} /> LinkedIn
              </a>
            </li>
          ))}
          <li className="border-t border-white/20 pt-2">
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className={row}>
              <Linkedin size={18} /> SYNAPSE on LinkedIn
            </a>
          </li>
          <li>
            <a href={NOTES_URL} target="_blank" rel="noopener noreferrer" className={row}>
              <Github size={18} /> Session notes on GitHub
            </a>
          </li>
        </ul>
      </div>
    </div>
    <div className="wrap relative">
      <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-white/20 py-4 text-sm text-white/80">
        <p>© {new Date().getFullYear()} SYNAPSE IIITM</p>
        <Link to="/privacy" className={row}>Privacy policy</Link>
      </div>
    </div>
  </footer>
  </div>
);

export default Footer;
