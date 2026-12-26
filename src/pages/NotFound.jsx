import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';

const NotFound = ({ title = 'This signal went nowhere', to = '/', action = 'Go to the home page' }) => (
  <PageHeader title={title} region="team">
    <p>The page may have moved, or the link may be mistyped.</p>
    <Link to={to} className="btn btn-dark mt-8">{action}</Link>
  </PageHeader>
);

export default NotFound;
