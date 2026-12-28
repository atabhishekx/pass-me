import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Mail,
  PartyPopper,
  Ticket,
  X,
} from 'lucide-react';
import { formatEventDate, formatEventTime } from '../utils/formatters.js';

const CONFETTI_PIECES = [
  { left: '8%', color: '#0D9488', delay: '0ms' },
  { left: '16%', color: '#F59E0B', delay: '120ms' },
  { left: '24%', color: '#2DD4BF', delay: '60ms' },
  { left: '34%', color: '#38BDF8', delay: '180ms' },
  { left: '44%', color: '#10B981', delay: '30ms' },
  { left: '54%', color: '#F43F5E', delay: '150ms' },
  { left: '64%', color: '#0D9488', delay: '90ms' },
  { left: '72%', color: '#FBBF24', delay: '210ms' },
  { left: '82%', color: '#2DD4BF', delay: '45ms' },
  { left: '90%', color: '#10B981', delay: '140ms' },
  { left: '29%', color: '#FB7185', delay: '240ms' },
  { left: '60%', color: '#38BDF8', delay: '200ms' },
];

export default function EnrollmentSuccessModal({ ticket, user, onClose }) {
  useEffect(() => {
    if (!ticket) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ticket, onClose]);

  if (!ticket) return null;

  const event = ticket.event || {};
  const firstName = (user?.name || 'there').split(' ')[0];

  const handleDownload = () => {
    if (!ticket.qrDataUrl) return;
    const link = document.createElement('a');
    link.href = ticket.qrDataUrl;
    link.download = `${ticket.ticketCode || 'pass-me-ticket'}.png`;
    link.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Enrollment confirmed"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Confetti blaster burst */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden"
        >
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="confetti-piece"
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animationDelay: piece.delay,
              }}
            />
          ))}
        </div>

        {/* Dark celebration header */}
        <div className="relative bg-[#0B1220] px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation modal"
            className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
            <PartyPopper className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 font-display text-2xl font-bold">
            You&apos;re in, {firstName}!
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Your seat is confirmed for <strong className="text-white">{event.title}</strong>.
          </p>
        </div>

        <div className="relative p-6 text-center">
          {ticket.qrDataUrl && (
            <div className="mx-auto w-fit rounded-xl border border-slate-200 bg-slate-50 p-3">
              <img
                src={ticket.qrDataUrl}
                alt={`QR pass ${ticket.ticketCode}`}
                className="h-44 w-44 rounded-lg bg-white object-contain p-1"
              />
            </div>
          )}

          <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Pass Code
          </p>
          <p className="mt-0.5 font-mono text-2xl font-bold tracking-wider text-slate-900">
            {ticket.ticketCode}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Single-entry verified
            </span>
            {event.date && (
              <span>
                {formatEventDate(event.date)} &middot; {formatEventTime(event.date)}
              </span>
            )}
          </div>

          {user?.email && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-3 py-1.5 text-[11px] font-medium text-teal-800">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Pass email sent to {user.email}
            </p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Save QR
            </button>
            <Link
              to="/my-tickets"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              My tickets
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
