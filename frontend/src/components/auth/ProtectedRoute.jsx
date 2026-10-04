import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { hasUsableToken, validateSession } from '../../services/auth';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [state, setState] = useState(() => (hasUsableToken() ? 'checking' : 'unauthenticated'));

  useEffect(() => {
    let isCurrent = true;
    validateSession().then(({ valid }) => {
      if (isCurrent) setState(valid ? 'authenticated' : 'unauthenticated');
    });
    return () => { isCurrent = false; };
  }, [location.pathname]);

  if (!hasUsableToken() || state === 'unauthenticated') return <Navigate to="/login" replace state={{ from: location }} />;
  if (state === 'checking') return <p className="route-loading" role="status">Verificando sua sessão…</p>;
  return children;
}
