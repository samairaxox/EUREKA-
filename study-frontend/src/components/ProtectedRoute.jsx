import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import LoadingState from './LoadingState';

export default function ProtectedRoute({ children }) {
  const { status, restore } = useAuth();
  const location = useLocation();
  if (status === 'loading') {
    return <LoadingState kind="page" title="Checking your study session…">
      Connecting to EUREKA and restoring your account.
    </LoadingState>;
  }
  if (status === 'unavailable') return <div className="eureka-loading-unavailable">
    <div role="alert"><strong>We couldn’t connect to EUREKA.</strong>
      <p>The server may be starting up. Check your connection and try again.</p></div>
    <button type="button" onClick={restore}>Try again</button>
    <Link to="/">Back to home</Link>
  </div>;
  if (status !== 'authenticated') {
    return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}
