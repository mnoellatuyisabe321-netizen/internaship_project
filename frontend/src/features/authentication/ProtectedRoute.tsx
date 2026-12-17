import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { authApi, cacheAuthUser, clearCachedAuthUser, type AuthRole, type AuthUser } from './authApi';

export default function ProtectedRoute({ role, children }: { role: AuthRole; children: ReactNode }) {
  const location = useLocation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    authApi.me().then(({ user: current }) => {
      if (active) { cacheAuthUser(current); setUser(current); }
    }).catch(() => {
      clearCachedAuthUser();
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  if (!ready) return <main className="auth-screen" aria-live="polite"><p style={{ margin: 'auto' }}>Checking your account…</p></main>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (user.role !== role) {
    const destination = user.role === 'admin' ? '/admin/dashboard' : user.role === 'company' ? '/company/dashboard' : '/';
    return <Navigate to={destination} replace />;
  }
  return children;
}
