import { Navigate } from 'react-router-dom';
import { useAuth } from '../context';

export default function Guard({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/welcome" replace />;
  if (role === 'admin' && user.role !== 'admin') return <Navigate to="/" replace />;
  if (role === 'customer' && user.role === 'admin') return <Navigate to="/admin" replace />;
  return children;
}