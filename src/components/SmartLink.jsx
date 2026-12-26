import { Link } from 'react-router-dom';
import { isExternal } from '../lib/links';

/** Router link for internal paths, new-tab anchor for external URLs. */
const SmartLink = ({ to, children, ...props }) =>
  isExternal(to) ? (
    <a href={to} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ) : (
    <Link to={to} {...props}>
      {children}
    </Link>
  );

export default SmartLink;
