export const EVENT_CATEGORIES = [
  { value: 'all', label: 'All events' },
  { value: 'technical', label: 'Technical' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'workshop', label: 'Workshops' },
  { value: 'sports', label: 'Sports' },
  { value: 'department', label: 'Department' },
  { value: 'club', label: 'Clubs' },
  { value: 'guest-lecture', label: 'Guest lectures' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  EVENT_CATEGORIES.filter((c) => c.value !== 'all').map((c) => [c.value, c.label])
);

export const CATEGORY_STYLES = {
  technical: 'bg-sky-50 text-sky-800 border-sky-200',
  cultural: 'bg-rose-50 text-rose-800 border-rose-200',
  workshop: 'bg-teal-50 text-teal-800 border-teal-200',
  sports: 'bg-amber-50 text-amber-800 border-amber-200',
  department: 'bg-slate-100 text-slate-800 border-slate-200',
  club: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'guest-lecture': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  other: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const formatEventDate = (isoDate) => {
  if (!isoDate) return 'TBA';
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate));
};

export const formatEventTime = (isoDate) => {
  if (!isoDate) return '';
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoDate));
};

export const formatINR = (amount) => {
  if (!amount || Number(amount) === 0) return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
};

export const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80';
