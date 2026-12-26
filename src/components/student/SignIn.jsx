import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { configured, signIn } from '../../lib/supabase';

const SignIn = () => {
  const [error, setError] = useState(null);
  if (!configured) return <p className="text-lg font-semibold">Student sign-in opens soon.</p>;
  return (
    <div>
      <button type="button" className="btn btn-dark" onClick={() => signIn().catch(() => setError('Could not reach the sign-in page. Try again.'))}>
        <LogIn size={20} /> Sign in with your college Google account
      </button>
      <p className="mt-3">Only @iiitmanipur.ac.in accounts can join. <Link to="/privacy" className="link">How your data is used</Link></p>
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
    </div>
  );
};

export default SignIn;
