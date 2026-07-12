// Route guard: renders children only when logged in, else redirects to login.
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { ReactNode } from 'react';

export default function RequireAdmin({ children }: { children: ReactNode }) {
  const { authed } = useAuth();
  if (!authed) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}
