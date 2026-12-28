import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  IndianRupee,
  Pencil,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { adminApi } from '../api/adminApi.js';
import { eventApi } from '../api/eventApi.js';
import { getErrorMessage } from '../api/client.js';
import EventFormModal from '../components/EventFormModal.jsx';
import QrScannerPanel from '../components/QrScannerPanel.jsx';
import {
  CATEGORY_LABELS,
  formatEventDate,
  formatINR,
} from '../utils/formatters.js';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'registrations', label: 'Registrations', icon: Users },
  { id: 'scanner', label: 'Gate scanner', icon: ScanLine },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');

  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [regSearch, setRegSearch] = useState('');
  const [regEventFilter, setRegEventFilter] = useState('');
  const [regCheckedInFilter, setRegCheckedInFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const loadStatsAndEvents = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, eventsData] = await Promise.all([
        adminApi.getStats(),
        eventApi.getEvents({ status: 'all', limit: 50, sort: 'newest' }),
      ]);
      setStats(statsData);
      setEvents(eventsData.events || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRegistrations = useCallback(async () => {
    try {
      const params = { limit: 100 };
      if (regSearch.trim()) params.q = regSearch.trim();
      if (regEventFilter) params.eventId = regEventFilter;
      if (regCheckedInFilter) params.checkedIn = regCheckedInFilter;

      const data = await adminApi.getRegistrations(params);
      setRegistrations(data.registrations || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load registrations.'));
    }
  }, [regSearch, regEventFilter, regCheckedInFilter]);

  useEffect(() => {
    loadStatsAndEvents();
  }, [loadStatsAndEvents]);

  useEffect(() => {
    if (activeTab === 'registrations') {
      const timer = setTimeout(loadRegistrations, 250);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [activeTab, loadRegistrations]);

  const handleDeleteEvent = async (ev) => {
    const confirmed = window.confirm(
      `Delete "${ev.title}"? Events with confirmed registrations cannot be deleted.`
    );
    if (!confirmed) return;

    try {
      await eventApi.deleteEvent(ev._id);
      toast.success('Event deleted.');
      loadStatsAndEvents();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete event.'));
    }
  };

  const handleReleaseExpired = async () => {
    try {
      const res = await adminApi.releaseExpired();
      toast.success(res.message);
      loadStatsAndEvents();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Cleanup failed.'));
    }
  };

  const overview = stats?.overview || {
    totalEvents: 0,
    upcomingEvents: 0,
    totalStudents: 0,
    confirmedRegistrations: 0,
    checkedInCount: 0,
    pendingPayments: 0,
    failedPayments: 0,
    totalRevenue: 0,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-teal-700">
            Admin Console
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Event operations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReleaseExpired}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Release expired holds
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create event
          </button>
        </div>
      </div>

      {/* Tab navigation */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="mt-6 flex items-center gap-1 overflow-x-auto border-b border-slate-200"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Verified Revenue
                  </span>
                  <IndianRupee className="h-4 w-4 text-teal-600" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {loading ? '—' : formatINR(overview.totalRevenue) === 'Free' ? '₹0' : formatINR(overview.totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {overview.pendingPayments} pending · {overview.failedPayments} failed
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Confirmed Passes
                  </span>
                  <Ticket className="h-4 w-4 text-teal-600" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {loading ? '—' : overview.confirmedRegistrations}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Across {overview.totalEvents} total event(s)
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Checked In
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {loading ? '—' : overview.checkedInCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {overview.confirmedRegistrations > 0
                    ? `${Math.round(
                        (overview.checkedInCount / overview.confirmedRegistrations) * 100
                      )}% turnout`
                    : 'No check-ins yet'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Students
                  </span>
                  <Users className="h-4 w-4 text-teal-600" aria-hidden="true" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {loading ? '—' : overview.totalStudents}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {overview.upcomingEvents} upcoming event(s)
                </p>
              </div>
            </div>

            {/* Event breakdown */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Event performance
                </h2>
                {!stats?.eventBreakdown?.length ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No confirmed registrations recorded yet.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                          <th className="pb-2.5 pr-4 font-semibold">Event</th>
                          <th className="pb-2.5 px-2 font-semibold">Passes</th>
                          <th className="pb-2.5 px-2 font-semibold">Checked in</th>
                          <th className="pb-2.5 pl-2 text-right font-semibold">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {stats.eventBreakdown.map((row) => (
                          <tr key={row.eventId}>
                            <td className="py-3 pr-4">
                              <p className="font-medium text-slate-900">{row.title}</p>
                              <p className="text-xs text-slate-500">
                                {CATEGORY_LABELS[row.category] || row.category}
                              </p>
                            </td>
                            <td className="py-3 px-2 font-mono text-xs text-slate-700">
                              {row.registrations} / {row.capacity}
                            </td>
                            <td className="py-3 px-2 font-mono text-xs text-emerald-700">
                              {row.checkedIn}
                            </td>
                            <td className="py-3 pl-2 text-right font-mono text-xs font-semibold text-slate-900">
                              {row.revenue > 0 ? formatINR(row.revenue) : '₹0'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-display text-base font-bold text-slate-900">
                  By category
                </h2>
                {!stats?.categoryBreakdown?.length ? (
                  <p className="mt-4 text-sm text-slate-500">No events yet.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {stats.categoryBreakdown.map((cat) => {
                      const pct = Math.min(
                        100,
                        Math.round(
                          (cat.registeredSeats / Math.max(1, cat.totalSeats)) * 100
                        )
                      );
                      return (
                        <li key={cat.category}>
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-800">
                              {CATEGORY_LABELS[cat.category] || cat.category} ({cat.eventCount})
                            </span>
                            <span className="font-mono text-slate-500">
                              {cat.registeredSeats}/{cat.totalSeats}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-teal-600"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* EVENTS TAB */}
        {activeTab === 'events' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Event</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Price</th>
                    <th className="px-4 py-3 font-semibold">Seats</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                        No events created yet. Click &ldquo;Create event&rdquo; to publish one.
                      </td>
                    </tr>
                  ) : (
                    events.map((ev) => (
                      <tr key={ev._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{ev.title}</p>
                          <p className="text-xs text-slate-500">
                            {CATEGORY_LABELS[ev.category] || ev.category} · {ev.venue}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {formatEventDate(ev.date)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                          {formatINR(ev.ticketPrice)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">
                          {ev.registeredCount || 0} / {ev.capacity}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                            {ev.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEvent(ev);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit ${ev.title}`}
                              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev)}
                              aria-label={`Delete ${ev.title}`}
                              className="rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REGISTRATIONS TAB */}
        {activeTab === 'registrations' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:max-w-xs">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder="Search PM- code, name, email..."
                  aria-label="Search registrations"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <select
                value={regEventFilter}
                onChange={(e) => setRegEventFilter(e.target.value)}
                aria-label="Filter by event"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="">All events</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>

              <select
                value={regCheckedInFilter}
                onChange={(e) => setRegCheckedInFilter(e.target.value)}
                aria-label="Filter by check-in status"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="">All check-in states</option>
                <option value="true">Checked in</option>
                <option value="false">Not checked in</option>
              </select>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Pass Code</th>
                      <th className="px-4 py-3 font-semibold">Attendee</th>
                      <th className="px-4 py-3 font-semibold">Event</th>
                      <th className="px-4 py-3 font-semibold">Payment</th>
                      <th className="px-4 py-3 font-semibold">Check-in</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {registrations.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                          No matching registrations found.
                        </td>
                      </tr>
                    ) : (
                      registrations.map((reg) => (
                        <tr key={reg._id}>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                            {reg.ticketCode || 'PENDING'}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">
                              {reg.user?.name || '—'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {reg.user?.email || '—'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {reg.event?.title || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs capitalize text-slate-700">
                            {reg.paymentStatus}
                            {reg.amountPaid > 0 && ` (${formatINR(reg.amountPaid)})`}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {reg.checkedIn ? (
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                Checked in
                              </span>
                            ) : (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                                Pending
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SCANNER TAB */}
        {activeTab === 'scanner' && (
          <QrScannerPanel onCheckedIn={loadStatsAndEvents} />
        )}
      </div>

      <EventFormModal
        isOpen={modalOpen}
        event={editingEvent}
        onClose={() => setModalOpen(false)}
        onSaved={loadStatsAndEvents}
      />
    </div>
  );
}
