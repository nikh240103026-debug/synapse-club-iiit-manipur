import { Link } from 'react-router-dom';
import { Github, Linkedin, Mail } from 'lucide-react';
import Logo from './Logo';
import { CONTACT_EMAIL, LINKEDIN_URL, NAV, NOTES_URL } from '../lib/links';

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
          {NAV.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className={row}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <div>
        <h2 className="h3 mb-2">Contact</h2>
        <ul>
          <li>
            <a href={`mailto:${CONTACT_EMAIL}`} className={`${row} break-all`}>
              <Mail size={18} className="shrink-0" /> {CONTACT_EMAIL}
            </a>
          </li>
          <li>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className={row}>
              <Linkedin size={18} /> LinkedIn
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
      <p className="border-t border-white/20 py-6 text-sm text-white/80">© {new Date().getFullYear()} SYNAPSE IIITM</p>
    </div>
  </footer>
  </div>
);

export default Footer;
