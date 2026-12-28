import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  MapPin,
  Ticket,
  Users,
} from 'lucide-react';
import { eventApi } from '../api/eventApi.js';
import { ticketApi } from '../api/ticketApi.js';
import { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { loadRazorpayScript } from '../utils/loadRazorpay.js';
import EnrollmentSuccessModal from '../components/EnrollmentSuccessModal.jsx';
import {
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  FALLBACK_BANNER,
  formatEventDate,
  formatEventTime,
  formatINR,
} from '../utils/formatters.js';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [registering, setRegistering] = useState(false);
  const [confirmedTicket, setConfirmedTicket] = useState(null);

  useEffect(() => {
    let active = true;

    const loadEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await eventApi.getEventById(id);
        if (active) setEvent(data.event);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Event not found.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadEvent();
    return () => {
      active = false;
    };
  }, [id]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    if (event.ticketPrice > 0) {
      setRegistering(true);
      try {
        const sdkLoaded = await loadRazorpayScript();
        if (!sdkLoaded) {
          toast.error('Unable to load Razorpay Checkout. Check your internet connection.');
          setRegistering(false);
          return;
        }

        const order = await ticketApi.createPaymentOrder(event._id);

        const options = {
          key: order.keyId,
          amount: order.amount,
          currency: order.currency || 'INR',
          name: 'pass-me',
          description: event.title,
          order_id: order.orderId,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
          },
          theme: {
            color: '#0D9488',
          },
          modal: {
            ondismiss: async () => {
              try {
                await ticketApi.failPayment(order.orderId);
                toast('Checkout cancelled. Seat reservation released.');
              } catch {
                // Silent cleanup; server TTL will also reclaim expired holds
              } finally {
                setRegistering(false);
              }
            },
          },
          handler: async (response) => {
            try {
              const verified = await ticketApi.verifyPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              toast.success(
                `Payment verified! Pass code: ${verified.ticket.ticketCode}`
              );
              setConfirmedTicket(verified.ticket);
            } catch (verifyErr) {
              toast.error(
                getErrorMessage(verifyErr, 'Payment verification failed.')
              );
            } finally {
              setRegistering(false);
            }
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', async (failure) => {
          toast.error(
            failure?.error?.description || 'Payment failed. Please try again.'
          );
          await ticketApi.failPayment(order.orderId).catch(() => {});
          setRegistering(false);
        });
        rzp.open();
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not start payment checkout.'));
        setRegistering(false);
      }
      return;
    }

    setRegistering(true);
    try {
      const data = await eventApi.registerFree(event._id);
      toast.success(`Pass confirmed! Code: ${data.ticket.ticketCode}`);
      setEvent((prev) => ({
        ...prev,
        registeredCount: (prev.registeredCount || 0) + 1,
        availableSeats: Math.max(0, (prev.availableSeats ?? prev.capacity) - 1),
      }));
      setConfirmedTicket(data.ticket);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not complete registration.'));
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-5 w-28 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 aspect-[21/9] w-full animate-pulse rounded-2xl bg-slate-200" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <div className="h-8 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-800"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="font-display text-lg font-bold">Event unavailable</h1>
              <p className="mt-1 text-sm">{error || 'This event could not be found.'}</p>
              <Link
                to="/"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to events
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const seatsLeft =
    typeof event.availableSeats === 'number'
      ? event.availableSeats
      : Math.max(0, event.capacity - (event.registeredCount || 0) - (event.reservedCount || 0));
  const usedSeats = event.capacity - seatsLeft;
  const fillPercent = Math.min(100, Math.round((usedSeats / Math.max(1, event.capacity)) * 100));
  const isSoldOut = seatsLeft === 0;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 lg:pb-12">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All events
      </Link>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:mt-5">
        <img
          src={event.bannerUrl || FALLBACK_BANNER}
          alt={event.title}
          className="aspect-[16/9] w-full object-cover sm:aspect-[21/9]"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 sm:mt-8 lg:grid-cols-3">
        {/* Main event details */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                CATEGORY_STYLES[event.category] || CATEGORY_STYLES.other
              }`}
            >
              {CATEGORY_LABELS[event.category] || event.category}
            </span>
            {event.organizerName && (
              <span className="text-xs font-medium text-slate-500">
                by {event.organizerName}
              </span>
            )}
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {event.title}
          </h1>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Date
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">
                  {formatEventDate(event.date)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Time
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">
                  {formatEventTime(event.date)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Venue
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">
                  {event.venue}
                </p>
              </div>
            </div>
          </div>

          <section className="mt-8">
            <h2 className="font-display text-lg font-bold text-slate-900">
              About this event
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
              {event.description}
            </p>
            {Array.isArray(event.tags) && event.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {event.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </section>

          {event.institution && (
            <div className="mt-8 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <Building2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Host context: {event.institution}</span>
            </div>
          )}
        </div>

        {/* Sticky pass card */}
        <aside className="lg:col-span-1">
          <div className="sticky top-24 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Pass price
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold text-slate-900">
                {formatINR(event.ticketPrice)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {event.ticketPrice === 0
                  ? 'Instant QR pass issued after registration.'
                  : 'Razorpay Test Mode payment verified server-side.'}
              </p>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Seat availability
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {seatsLeft} / {event.capacity}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isSoldOut
                        ? 'bg-rose-500'
                        : fillPercent >= 80
                        ? 'bg-amber-500'
                        : 'bg-teal-600'
                    }`}
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pass-tear-line mx-0" aria-hidden="true" />

            <div className="p-5">
              <button
                type="button"
                disabled={isSoldOut || registering}
                onClick={handleRegister}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                {isSoldOut
                  ? 'Sold out'
                  : registering
                  ? 'Issuing pass...'
                  : event.ticketPrice === 0
                  ? isAuthenticated
                    ? 'Claim free pass'
                    : 'Log in to claim pass'
                  : isAuthenticated
                  ? `Buy pass (${formatINR(event.ticketPrice)})`
                  : 'Log in to buy pass'}
              </button>
              <p className="mt-3 text-center text-[11px] text-slate-500">
                Unique <span className="font-mono">PM-</span> code &middot; One pass per student
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Sticky mobile bottom CTA bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-lg font-bold leading-tight text-slate-900">
              {formatINR(event.ticketPrice)}
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              {isSoldOut ? 'Sold out' : `${seatsLeft} / ${event.capacity} seats left`}
            </p>
          </div>
          <button
            type="button"
            disabled={isSoldOut || registering}
            onClick={handleRegister}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300 disabled:text-slate-600"
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            {isSoldOut
              ? 'Sold out'
              : registering
              ? 'Processing...'
              : event.ticketPrice === 0
              ? isAuthenticated
                ? 'Claim pass'
                : 'Log in'
              : isAuthenticated
              ? 'Buy pass'
              : 'Log in'}
          </button>
        </div>
      </div>

      <EnrollmentSuccessModal
        ticket={confirmedTicket}
        user={user}
        onClose={() => setConfirmedTicket(null)}
      />
    </div>
  );
}
