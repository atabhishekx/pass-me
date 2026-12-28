import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, X } from 'lucide-react';
import { eventApi } from '../api/eventApi.js';
import { getErrorMessage } from '../api/client.js';
import { EVENT_CATEGORIES } from '../utils/formatters.js';

const toLocalDateTimeInput = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'technical',
  date: '',
  venue: '',
  ticketPrice: '0',
  capacity: '100',
  organizerName: '',
  bannerUrl: '',
  status: 'published',
};

export default function EventFormModal({ isOpen, event, onClose, onSaved }) {
  const isEditing = Boolean(event?._id);
  const [form, setForm] = useState(INITIAL_FORM);
  const [bannerFile, setBannerFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setBannerFile(null);

    if (event) {
      setForm({
        title: event.title || '',
        description: event.description || '',
        category: event.category || 'technical',
        date: toLocalDateTimeInput(event.date),
        venue: event.venue || '',
        ticketPrice: String(event.ticketPrice ?? 0),
        capacity: String(event.capacity ?? 100),
        organizerName: event.organizerName || '',
        bannerUrl: event.bannerUrl || '',
        status: event.status || 'published',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [isOpen, event]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const isoDate = form.date ? new Date(form.date).toISOString() : '';

      let payload;
      if (bannerFile) {
        payload = new FormData();
        payload.append('title', form.title.trim());
        payload.append('description', form.description.trim());
        payload.append('category', form.category);
        payload.append('date', isoDate);
        payload.append('venue', form.venue.trim());
        payload.append('ticketPrice', String(Number(form.ticketPrice) || 0));
        payload.append('capacity', String(Number(form.capacity) || 1));
        payload.append('organizerName', form.organizerName.trim());
        payload.append('status', form.status);
        payload.append('banner', bannerFile);
      } else {
        payload = {
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          date: isoDate,
          venue: form.venue.trim(),
          ticketPrice: Number(form.ticketPrice) || 0,
          capacity: Number(form.capacity) || 1,
          organizerName: form.organizerName.trim(),
          bannerUrl: form.bannerUrl.trim(),
          status: form.status,
        };
      }

      if (isEditing) {
        await eventApi.updateEvent(event._id, payload);
        toast.success('Event updated.');
      } else {
        await eventApi.createEvent(payload);
        toast.success('Event created.');
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save event.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit event' : 'Create event'}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {isEditing ? 'Edit event' : 'Create new event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="ev-title" className="block text-xs font-semibold text-slate-700">
                Event title
              </label>
              <input
                id="ev-title"
                name="title"
                type="text"
                required
                minLength={3}
                value={form.title}
                onChange={handleChange}
                placeholder="Zephyr AI Hackathon 2027"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ev-desc" className="block text-xs font-semibold text-slate-700">
                Description
              </label>
              <textarea
                id="ev-desc"
                name="description"
                rows={3}
                required
                minLength={10}
                value={form.description}
                onChange={handleChange}
                placeholder="What attendees should know about the event..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-category" className="block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                id="ev-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                {EVENT_CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ev-status" className="block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                id="ev-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label htmlFor="ev-date" className="block text-xs font-semibold text-slate-700">
                Date &amp; time
              </label>
              <input
                id="ev-date"
                name="date"
                type="datetime-local"
                required
                value={form.date}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-venue" className="block text-xs font-semibold text-slate-700">
                Venue
              </label>
              <input
                id="ev-venue"
                name="venue"
                type="text"
                required
                value={form.venue}
                onChange={handleChange}
                placeholder="Main Auditorium"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-price" className="block text-xs font-semibold text-slate-700">
                Ticket price (INR)
              </label>
              <input
                id="ev-price"
                name="ticketPrice"
                type="number"
                min="0"
                step="1"
                required
                value={form.ticketPrice}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-capacity" className="block text-xs font-semibold text-slate-700">
                Capacity
              </label>
              <input
                id="ev-capacity"
                name="capacity"
                type="number"
                min="1"
                step="1"
                required
                value={form.capacity}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ev-org" className="block text-xs font-semibold text-slate-700">
                Organizer / committee <span className="font-normal text-slate-400">(opt.)</span>
              </label>
              <input
                id="ev-org"
                name="organizerName"
                type="text"
                value={form.organizerName}
                onChange={handleChange}
                placeholder="AI & ML Student Committee"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-banner-file" className="block text-xs font-semibold text-slate-700">
                Upload banner <span className="font-normal text-slate-400">(Cloudinary)</span>
              </label>
              <label
                htmlFor="ev-banner-file"
                className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-600 hover:border-teal-500 hover:text-teal-700"
              >
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {bannerFile ? bannerFile.name : 'JPEG, PNG, WebP (max 5 MB)'}
                </span>
                <input
                  id="ev-banner-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label htmlFor="ev-banner-url" className="block text-xs font-semibold text-slate-700">
                Or banner URL <span className="font-normal text-slate-400">(opt.)</span>
              </label>
              <input
                id="ev-banner-url"
                name="bannerUrl"
                type="url"
                disabled={Boolean(bannerFile)}
                value={form.bannerUrl}
                onChange={handleChange}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
