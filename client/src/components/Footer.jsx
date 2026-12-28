import { QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();
  const institution =
    import.meta.env.VITE_INSTITUTION_NAME ||
    'Configurable Campus Event Ecosystem';

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-600 text-white">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-slate-900">
              pass-me
            </p>
            <p className="text-xs text-slate-500">
              Instant QR fest passes. Zero gate queues.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500">
          <span>
            Built by <span className="font-semibold text-slate-700">Abhishek Vishwakarma</span>
          </span>
          <span>{institution}</span>
          <Link to="/" className="hover:text-slate-900">
            Events
          </Link>
          {isAuthenticated ? (
            <Link
              to={isAdmin ? '/admin' : '/my-tickets'}
              className="hover:text-slate-900"
            >
              {isAdmin ? 'Admin console' : 'My tickets'}
            </Link>
          ) : (
            <Link to="/login" className="hover:text-slate-900">
              Log in
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
