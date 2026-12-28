import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import BrandLogo from './BrandLogo.jsx';

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.55v-2.16c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.39-5.25 5.67.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.55A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
      <path d="M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5ZM3 9.75h4v11.5H3V9.75Zm6.5 0h3.83v1.57h.05c.53-1 1.84-2.07 3.79-2.07 4.05 0 4.8 2.67 4.8 6.13v5.87h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75v5.29h-4V9.75Z" />
    </svg>
  );
}

export default function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();
  const institution =
    import.meta.env.VITE_INSTITUTION_NAME ||
    'Configurable Campus Event Ecosystem';

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" showWordmark={false} />
          <div>
            <p className="font-display text-sm font-bold text-slate-900">
              pass<span className="text-teal-600">-</span>me
            </p>
            <p className="text-xs text-slate-500">
              Instant QR fest passes. Zero gate queues.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span>
            Built by{' '}
            <a
              href="https://www.linkedin.com/in/atabhishekx/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-800 hover:text-teal-700"
            >
              Abhishek Vishwakarma
            </a>
          </span>
          <a
            href="https://github.com/atabhishekx/pass-me"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="pass-me GitHub repository"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
          >
            <GitHubIcon />
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/in/atabhishekx/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abhishek Vishwakarma on LinkedIn"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-700"
          >
            <LinkedInIcon />
            LinkedIn
          </a>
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
          <span className="hidden text-slate-400 lg:inline">{institution}</span>
        </div>
      </div>
    </footer>
  );
}
