import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  QrCode,
  ScanLine,
  Search,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { eventApi } from '../api/eventApi.js';
import { getErrorMessage } from '../api/client.js';
import EventCard from '../components/EventCard.jsx';
import EventCardSkeleton from '../components/EventCardSkeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { EVENT_CATEGORIES } from '../utils/formatters.js';

const SAMPLE_PASSES = [
  {
    name: 'Abhishek Vishwakarma',
    role: 'Builder · Technical',
    event: 'Zephyr AI Hackathon',
    venue: 'Main Auditorium · Gate A',
    code: 'PM-3A9F0C12',
    price: 'INR 299',
  },
  {
    name: 'Sanchita Warkad',
    role: 'Cultural · Front Row',
    event: 'Sojourn Cultural Night',
    venue: 'Open Air Amphitheatre',
    code: 'PM-7B4E19A0',
    price: 'INR 199',
  },
  {
    name: 'Radha',
    role: 'Workshop · Lab Access',
    event: 'Full-Stack API Workshop',
    venue: 'Seminar Hall B, 3rd Floor',
    code: 'PM-9C12F84D',
    price: 'Free Pass',
  },
  {
    name: 'Krishna',
    role: 'Sports · Court Pass',
    event: 'Inter-Dept Futsal Cup',
    venue: 'College Sports Turf',
    code: 'PM-5E08A31F',
    price: 'Free Pass',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: 'Discover campus events',
    desc: 'Filter hackathons, cultural nights, workshops, sports, and clubs by price or date.',
  },
  {
    icon: Ticket,
    title: 'Claim or pay securely',
    desc: 'Free passes issue instantly. Paid passes reserve a seat and verify via Razorpay.',
  },
  {
    icon: ScanLine,
    title: 'Scan once at the gate',
    desc: 'Volunteers scan your PM- QR code in under a second with duplicate-entry blocking.',
  },
];

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [category, setCategory] = useState(initialCategory);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [priceType, setPriceType] = useState(searchParams.get('priceType') || 'all');

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [sampleIdx, setSampleIdx] = useState(0);

  const activeSample = SAMPLE_PASSES[sampleIdx];

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (category !== 'all') nextParams.set('category', category);
    if (debouncedQuery) nextParams.set('q', debouncedQuery);
    if (priceType !== 'all') nextParams.set('priceType', priceType);
    setSearchParams(nextParams, { replace: true });
  }, [category, debouncedQuery, priceType, setSearchParams]);

  useEffect(() => {
    let active = true;

    const fetchEvents = async () => {
      setLoading(true);
      setError('');

      try {
        const params = { limit: 24, sort: 'date' };
        if (category !== 'all') params.category = category;
        if (debouncedQuery) params.q = debouncedQuery;
        if (priceType !== 'all') params.priceType = priceType;

        const data = await eventApi.getEvents(params);
        if (active) setEvents(data.events || []);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load events.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchEvents();
    return () => {
      active = false;
    };
  }, [category, debouncedQuery, priceType, reloadTick]);

  const clearFilters = () => {
    setCategory('all');
    setSearchInput('');
    setDebouncedQuery('');
    setPriceType('all');
  };

  return (
    <div>
      {/* Hero section — crisp Swiss ticket-stub aesthetic */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              Campus Fest Ticketing Platform
            </p>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
              Instant QR fest passes.
              <br />
              <span className="text-teal-700">Zero gate queues.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Browse technical hackathons, cultural nights, workshops, and club
              events. Book free or paid passes in seconds and breeze through
              check-in with a verified <span className="font-mono font-semibold text-slate-800">PM-</span> QR pass.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#events"
                className="inline-flex items-center justify-center rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              >
                Explore events
              </a>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Atomic seat limits &middot; Single-scan QR security
              </div>
            </div>
          </div>

          {/* Signature interactive tactile pass-stub preview */}
          <div className="animate-fade-up lg:col-span-5" style={{ animationDelay: '90ms' }}>
            <div className="card-lift mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <span className="font-display text-sm font-bold text-slate-900">
                  pass-me
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Live Preview
                </span>
              </div>

              <div className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                  {activeSample.role}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900">
                  {activeSample.event}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {activeSample.venue} &middot; {activeSample.name}
                </p>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Pass Code
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-semibold text-slate-900">
                      {activeSample.code}
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-700">
                      Verified for single entry
                    </p>
                  </div>
                  <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900">
                    <QrCode className="h-11 w-11" aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className="animate-scan-sweep pointer-events-none absolute inset-x-1 top-0 h-0.5 rounded-full bg-teal-500 shadow-[0_0_8px_#0d9488]"
                    />
                  </div>
                </div>

                {/* Interactive attendee switcher */}
                <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Preview sample pass">
                  {SAMPLE_PASSES.map((person, idx) => (
                    <button
                      key={person.code}
                      type="button"
                      onClick={() => setSampleIdx(idx)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        idx === sampleIdx
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {person.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pass-tear-line mx-0" aria-hidden="true" />

              <div className="flex items-center justify-between px-5 py-3 text-xs text-slate-500">
                <span>Scan at gate &lt; 1s</span>
                <span className="font-mono font-semibold text-slate-800">
                  {activeSample.price}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Crisp 3-step explainer strip */}
      <section className="border-b border-slate-200 bg-slate-50/70">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-7 sm:grid-cols-3 sm:px-6">
          {HOW_IT_WORKS.map(({ icon: Icon, title, desc }, idx) => (
            <div
              key={title}
              className="animate-fade-up flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4"
              style={{ animationDelay: `${idx * 70}ms` }}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  {title}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Event catalog & filters */}
      <section
        id="events"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
        aria-labelledby="events-heading"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="events-heading"
              className="font-display text-2xl font-bold text-slate-900"
            >
              Upcoming events
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Filter by category, price, or search by venue and committee.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search events or venues..."
                aria-label="Search events"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={priceType}
              onChange={(e) => setPriceType(e.target.value)}
              aria-label="Filter by price"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
            >
              <option value="all">All prices</option>
              <option value="free">Free only</option>
              <option value="paid">Paid only</option>
            </select>
          </div>
        </div>

        {/* Category pill bar */}
        <div
          className="mt-5 flex items-center gap-2 overflow-x-auto pb-2"
          role="tablist"
          aria-label="Event categories"
        >
          {EVENT_CATEGORIES.map((item) => {
            const active = category === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(item.value)}
                className={`shrink-0 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Event grid states */}
        <div className="mt-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <EventCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Could not load events</p>
                  <p className="mt-0.5 text-rose-700">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReloadTick((n) => n + 1)}
                className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No matching events found"
              description="Try clearing your search or switching to another event category."
              action={
                (category !== 'all' || debouncedQuery || priceType !== 'all') && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Clear filters
                  </button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event, idx) => (
                <div
                  key={event._id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx, 8) * 55}ms` }}
                >
                  <EventCard event={event} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
