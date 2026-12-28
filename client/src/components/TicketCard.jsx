import { useState } from 'react';
import toast from 'react-hot-toast';
import { Calendar, CheckCircle2, Clock, Download, Mail, MapPin, Maximize2, XCircle } from 'lucide-react';
import { ticketApi } from '../api/ticketApi.js';
import { getErrorMessage } from '../api/client.js';
import {
  CATEGORY_LABELS,
  formatEventDate,
  formatEventTime,
  formatINR,
} from '../utils/formatters.js';

const STATUS_BADGES = {
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  expired: 'bg-slate-100 text-slate-600 border-slate-200',
};

const CANCEL_WINDOW_MS = 72 * 60 * 60 * 1000;

export default function TicketCard({ ticket, onExpand, onCancelled }) {
  const event = ticket.event || {};
  const isConfirmed = ticket.registrationStatus === 'confirmed';
  const [sendingEmail, setSendingEmail] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const canCancel =
    isConfirmed &&
    !ticket.checkedIn &&
    event.date &&
    new Date(event.date).getTime() - Date.now() >= CANCEL_WINDOW_MS;

  const handleCancel = async () => {
    const ok = window.confirm(
      `Cancel enrollment for "${event.title}" (${ticket.ticketCode})? This releases your seat immediately.`
    );
    if (!ok) return;

    setCancelling(true);
    try {
      const res = await ticketApi.cancelEnrollment(ticket.ticketCode);
      toast.success(res.message || 'Enrollment cancelled.');
      if (onCancelled) onCancelled();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel enrollment.'));
    } finally {
      setCancelling(false);
    }
  };

  const handleSendEmail = async () => {
    if (!ticket.ticketCode) return;
    setSendingEmail(true);
    try {
      const res = await ticketApi.emailTicket(ticket.ticketCode);
      toast.success(res.message || 'QR pass emailed.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send email right now.'));
    } finally {
      setSendingEmail(false);
    }
  };

  const handleDownload = () => {
    if (!ticket.qrDataUrl) return;
    const link = document.createElement('a');
    link.href = ticket.qrDataUrl;
    link.download = `${ticket.ticketCode || 'pass-me-ticket'}.png`;
    link.click();
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
            {CATEGORY_LABELS[event.category] || event.category || 'Event pass'}
          </p>
          <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900">
            {event.title || 'Event removed'}
          </h3>
        </div>
        <span
          className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${
            STATUS_BADGES[ticket.registrationStatus] || STATUS_BADGES.expired
          }`}
        >
          {ticket.registrationStatus}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              {formatEventDate(event.date)}
              {event.date && ` · ${formatEventTime(event.date)}`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{event.venue || 'Venue TBA'}</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Pass code
            </p>
            <p className="mt-0.5 truncate font-mono text-base font-semibold text-slate-900">
              {ticket.ticketCode || 'PENDING'}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-slate-600">
              {ticket.checkedIn ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Checked in</span>
                </>
              ) : isConfirmed ? (
                <>
                  <Clock className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  <span className="text-teal-700">Ready for entry</span>
                </>
              ) : (
                <span className="capitalize">Payment: {ticket.paymentStatus}</span>
              )}
            </p>
          </div>

          {isConfirmed && ticket.qrDataUrl && (
            <button
              type="button"
              onClick={() => onExpand(ticket)}
              className="group relative shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-1 transition-colors hover:border-teal-500"
              aria-label={`Enlarge QR code for ${ticket.ticketCode}`}
            >
              <img
                src={ticket.qrDataUrl}
                alt={`QR pass ${ticket.ticketCode}`}
                className="h-20 w-20 object-contain"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition-all group-hover:bg-slate-900/35 group-hover:opacity-100">
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="pass-tear-line mx-0" aria-hidden="true" />

      <div className="flex flex-col gap-3 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <span className="font-mono text-sm font-semibold text-slate-800 sm:text-xs">
          {ticket.paymentStatus === 'free'
            ? 'Free Pass'
            : formatINR(ticket.amountPaid)}
        </span>

        {isConfirmed && ticket.qrDataUrl && (
          <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-1.5">
            <button
              type="button"
              disabled={sendingEmail}
              onClick={handleSendEmail}
              className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 font-medium text-teal-800 hover:bg-teal-100 disabled:opacity-60 sm:min-h-0 sm:rounded-md sm:py-1"
            >
              <Mail className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
              {sendingEmail ? '...' : 'Email'}
            </button>
            <button
              type="button"
              onClick={() => onExpand(ticket)}
              className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 sm:min-h-0 sm:rounded-md sm:py-1"
            >
              <Maximize2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
              QR
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 font-medium text-white hover:bg-slate-800 sm:min-h-0 sm:rounded-md sm:py-1"
            >
              <Download className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
              Save
            </button>
          </div>
        )}
      </div>

      {isConfirmed && !ticket.checkedIn && (
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11px]">
          {canCancel ? (
            <>
              <span className="text-slate-500">Free cancellation &ge;72h prior</span>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {cancelling ? 'Cancelling...' : 'Cancel enrollment'}
              </button>
            </>
          ) : (
            <span className="text-slate-500">
              Cancellation closed (within 72h of event)
            </span>
          )}
        </div>
      )}
    </article>
  );
}
