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
    category: 'Technical',
    tag: 'Hackathon · Gate A',
    event: 'Zephyr AI Hackathon',
    venue: 'Main Auditorium · Fast Track',
    code: 'PM-3A9F0C12',
    price: 'INR 299',
  },
  {
    category: 'Cultural',
    tag: 'Main Stage · Evening',
    event: 'Sojourn Cultural Night',
    venue: 'Open Air Amphitheatre',
    code: 'PM-7B4E19A0',
    price: 'INR 199',
  },
  {
    category: 'Workshop',
    tag: 'Hands-on · Lab Access',
    event: 'Full-Stack API Workshop',
    venue: 'Seminar Hall B, 3rd Floor',
    code: 'PM-9C12F84D',
    price: 'Free Pass',
  },
  {
    category: 'Sports',
    tag: 'Tournament · Entry Pass',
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
    const timer = setInterval(() => {
      setSampleIdx((prev) => (prev + 1) % SAMPLE_PASSES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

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
      {/* Hero section — bold slate + signal teal ticket-stub experience */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#0B1220] text-white">
        <div
          aria-hidden="true"
          className="hero-dot-grid pointer-events-none absolute inset-0 opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-22">
          <div className="animate-fade-up lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold text-teal-200 sm:text-xs">
              <span className="h-2 w-2 animate-pulse rounded-full bg-teal-400" aria-hidden="true" />
              Instant QR issuance &middot; Live gate verification
            </p>
            <h1 className="mt-4 font-display text-[2.15rem] font-bold leading-[1.08] tracking-tight text-white sm:mt-5 sm:text-5xl lg:text-[3.4rem]">
              Instant QR fest passes.
              <br />
              <span className="text-teal-300">Zero gate queues.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:mt-5 sm:text-lg">
              Book free or paid campus events in seconds. Every pass gets a
              cryptographic <span className="font-mono font-semibold text-white">PM-</span> code
              verified once at the gate — built for high-speed college fests.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href="#events"
                className="inline-flex w-full items-center justify-center rounded-lg bg-teal-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-all hover:-translate-y-0.5 hover:bg-teal-400 sm:w-auto sm:py-2.5"
              >
                Explore events
              </a>
              <span className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-xs font-medium text-slate-300 sm:w-auto">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                Razorpay verified &middot; Atomic seat caps
              </span>
            </div>

            {/* Clean trust metrics */}
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-slate-800 pt-6">
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Gate scan
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-white">&lt; 1s</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Pass codes
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-teal-300">100%</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Duplicates
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-emerald-400">0</dd>
              </div>
            </dl>
          </div>

          {/* Floating interactive event-category pass preview (no personal names) */}
          <div className="animate-fade-up lg:col-span-5" style={{ animationDelay: '110ms' }}>
            <div className="animate-float-pass mx-auto max-w-sm rounded-2xl border border-slate-700/80 bg-white text-slate-900 shadow-2xl shadow-teal-950/50">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <span className="font-display text-sm font-bold text-slate-900">
                  pass<span className="text-teal-600">-</span>me
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {activeSample.category}
                </span>
              </div>

              <div className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                  {activeSample.tag}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900">
                  {activeSample.event}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {activeSample.venue}
                </p>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Pass Code
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-semibold text-slate-900">
                      {activeSample.code}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Single-entry verified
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

                {/* Auto-rotating category indicator dots (no names) */}
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-1.5" role="group" aria-label="Preview event category pass">
                    {SAMPLE_PASSES.map((item, idx) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setSampleIdx(idx)}
                        aria-label={`Preview ${item.category} pass`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === sampleIdx
                            ? 'w-7 bg-teal-600'
                            : 'w-2 bg-slate-200 hover:bg-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] font-medium text-slate-400">
                    0{sampleIdx + 1} / 0{SAMPLE_PASSES.length}
                  </span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300" aria-hidden="true" />

              <div className="flex items-center justify-between px-5 py-3 text-xs text-slate-500">
                <span>Instant digital pass</span>
                <span className="font-mono font-semibold text-slate-900">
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
          className="no-scrollbar mt-5 flex snap-x items-center gap-2 overflow-x-auto pb-2"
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
