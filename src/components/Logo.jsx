import { LOGO_PATH } from '../assets/logo-path';

const Logo = ({ className = '' }) => (
  <svg viewBox="0 0 1206 1200" className={className} fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d={LOGO_PATH} />
  </svg>
);

export default Logo;
