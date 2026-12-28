import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, MapPin } from 'lucide-react';
import {
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  FALLBACK_BANNER,
  formatEventDate,
  formatINR,
} from '../utils/formatters.js';

export default function EventCard({ event }) {
  const seatsLeft =
    typeof event.availableSeats === 'number'
      ? event.availableSeats
      : Math.max(0, event.capacity - (event.registeredCount || 0) - (event.reservedCount || 0));

  const fillPercent = Math.min(
    100,
    Math.round(((event.capacity - seatsLeft) / Math.max(1, event.capacity)) * 100)
  );
  const isSoldOut = seatsLeft === 0;
  const isFillingFast = !isSoldOut && fillPercent >= 80;

  return (
    <Link
      to={`/events/${event._id}`}
      className="card-lift group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-teal-500"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <img
          src={event.bannerUrl || FALLBACK_BANNER}
          alt={event.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span
          className={`absolute left-3 top-3 rounded-md border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
            CATEGORY_STYLES[event.category] || CATEGORY_STYLES.other
          }`}
        >
          {CATEGORY_LABELS[event.category] || event.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {event.organizerName && (
          <p className="mb-1 truncate text-[11px] font-semibold uppercase tracking-wide text-teal-700">
            {event.organizerName}
          </p>
        )}

        <h3 className="line-clamp-1 font-display text-lg font-bold text-slate-900 group-hover:text-teal-700">
          {event.title}
        </h3>

        <p className="mt-1 line-clamp-2 text-sm text-slate-600">
          {event.description}
        </p>

        {Array.isArray(event.tags) && event.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {event.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3.5 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{formatEventDate(event.date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        {/* Mini live capacity bar */}
        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isSoldOut
                ? 'bg-rose-500'
                : isFillingFast
                ? 'bg-amber-500'
                : 'bg-teal-600'
            }`}
            style={{ width: `${Math.max(4, fillPercent)}%` }}
          />
        </div>

        {/* Perforated ticket divider */}
        <div className="pass-tear-line -mx-4 my-3.5" aria-hidden="true" />

        <div className="mt-auto flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-base font-semibold text-slate-900">
              {formatINR(event.ticketPrice)}
            </p>
            <p
              className={`text-[11px] font-medium ${
                isSoldOut
                  ? 'text-rose-600'
                  : isFillingFast
                  ? 'text-amber-700'
                  : 'text-slate-500'
              }`}
            >
              {isSoldOut
                ? 'Sold out'
                : `${seatsLeft} / ${event.capacity} seats left`}
            </p>
          </div>

          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors group-hover:bg-teal-600 group-hover:text-white">
            View pass
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
