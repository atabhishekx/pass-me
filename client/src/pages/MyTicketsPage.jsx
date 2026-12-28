import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Ticket, X } from 'lucide-react';
import { ticketApi } from '../api/ticketApi.js';
import { getErrorMessage } from '../api/client.js';
import TicketCard from '../components/TicketCard.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTicket, setActiveTicket] = useState(null);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await ticketApi.getMyTickets();
        if (active) setTickets(data.tickets || []);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load your passes.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  useEffect(() => {
    if (!activeTicket) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveTicket(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTicket]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            My tickets
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Present your QR pass at the event gate for instant verification.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex w-fit items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Browse more events
        </Link>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : tickets.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No passes yet"
            description="Once you register for a free event or complete a paid booking, your QR pass appears right here."
            action={
              <Link
                to="/"
                className="inline-flex items-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Explore events
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tickets.map((ticket) => (
              <TicketCard
                key={ticket._id}
                ticket={ticket}
                onExpand={setActiveTicket}
                onCancelled={() => setReloadTick((n) => n + 1)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen QR gate-scan modal */}
      {activeTicket && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged QR pass"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setActiveTicket(null)}
        >
          <div
            className="animate-modal-pop w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between text-left">
              <div>
                <p className="font-mono text-xs font-semibold text-teal-700">
                  pass-me entry pass
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                  {activeTicket.event?.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                aria-label="Close QR modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mx-auto mt-5 w-fit rounded-xl border border-slate-200 bg-white p-3">
              <img
                src={activeTicket.qrDataUrl}
                alt={`QR code for ${activeTicket.ticketCode}`}
                className="h-60 w-60 object-contain"
              />
            </div>

            <p className="mt-4 font-mono text-xl font-bold tracking-wider text-slate-900">
              {activeTicket.ticketCode}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {activeTicket.checkedIn
                ? 'This pass has already been scanned for entry.'
                : 'Increase screen brightness for fastest scanning.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
