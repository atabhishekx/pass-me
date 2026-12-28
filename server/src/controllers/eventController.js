import {
  deleteBannerByPublicId,
  isCloudinaryConfigured,
  uploadBannerBuffer,
} from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  EVENT_CATEGORIES,
  escapeRegex,
  isValidObjectId,
  validateEventInput,
} from '../utils/validators.js';

const SORT_MAP = {
  date: { date: 1 },
  date_desc: { date: -1 },
  newest: { createdAt: -1 },
  price_asc: { ticketPrice: 1, date: 1 },
  price_desc: { ticketPrice: -1, date: 1 },
};

/**
 * @route   GET /api/events
 * @access  Public
 * @desc    List events with search, category/price filtering, sorting, and pagination
 */
export const getEvents = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    priceType,
    status = 'published',
    upcoming,
    sort = 'date',
    page = '1',
    limit = '12',
  } = req.query;

  const filter = {};

  if (status && status !== 'all') {
    filter.status = String(status).trim().toLowerCase();
  }

  if (category && category !== 'all') {
    const normalizedCategory = String(category).trim().toLowerCase();
    if (!EVENT_CATEGORIES.includes(normalizedCategory)) {
      throw new ApiError(
        400,
        `Invalid category filter. Allowed values: ${EVENT_CATEGORIES.join(', ')}.`
      );
    }
    filter.category = normalizedCategory;
  }

  if (priceType === 'free') {
    filter.ticketPrice = 0;
  } else if (priceType === 'paid') {
    filter.ticketPrice = { $gt: 0 };
  }

  if (upcoming === 'true') {
    filter.date = { $gte: new Date() };
  }

  if (q && String(q).trim()) {
    const safePattern = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [
      { title: safePattern },
      { description: safePattern },
      { venue: safePattern },
      { organizerName: safePattern },
    ];
  }

  const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNumber = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const skip = (pageNumber - 1) * limitNumber;
  const sortOrder = SORT_MAP[sort] || SORT_MAP.date;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNumber)
      .populate('createdBy', 'name institution'),
    Event.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      events,
      pagination: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber) || 1,
      },
    },
  });
});

/**
 * @route   GET /api/events/:id
 * @access  Public
 * @desc    Fetch a single event by ID
 */
export const getEventById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid event ID format.');
  }

  const event = await Event.findById(id).populate('createdBy', 'name institution');
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  res.status(200).json({
    success: true,
    data: { event },
  });
});

/**
 * @route   POST /api/events
 * @access  Admin
 * @desc    Create a new event (supports optional multipart banner upload)
 */
export const createEvent = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateEventInput(req.body || {});
  if (!isValid) {
    throw new ApiError(400, 'Please fix the validation errors.', errors);
  }

  let bannerUrl = data.bannerUrl || '';
  let bannerPublicId = '';

  if (req.file) {
    if (!isCloudinaryConfigured) {
      throw new ApiError(
        503,
        'Cloudinary is not configured yet. Configure Cloudinary env vars or provide a bannerUrl.'
      );
    }
    const uploaded = await uploadBannerBuffer(req.file.buffer);
    bannerUrl = uploaded.url;
    bannerPublicId = uploaded.publicId;
  }

  const event = await Event.create({
    ...data,
    bannerUrl,
    bannerPublicId,
    institution: req.body.institution
      ? String(req.body.institution).trim().slice(0, 160)
      : env.institutionName,
    createdBy: req.user._id,
    registeredCount: 0,
    reservedCount: 0,
  });

  res.status(201).json({
    success: true,
    message: 'Event created successfully.',
    data: { event },
  });
});

/**
 * @route   PUT /api/events/:id
 * @access  Admin
 * @desc    Update an existing event (prevents shrinking capacity below allocated seats)
 */
export const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid event ID format.');
  }

  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  const { isValid, errors, data } = validateEventInput(req.body || {}, {
    isUpdate: true,
  });
  if (!isValid) {
    throw new ApiError(400, 'Please fix the validation errors.', errors);
  }

  const allocatedSeats = event.registeredCount + event.reservedCount;
  if (data.capacity !== undefined && data.capacity < allocatedSeats) {
    throw new ApiError(
      400,
      `Capacity cannot be reduced below currently allocated seats (${allocatedSeats}).`
    );
  }

  if (req.file) {
    if (!isCloudinaryConfigured) {
      throw new ApiError(
        503,
        'Cloudinary is not configured yet. Configure Cloudinary env vars or provide a bannerUrl.'
      );
    }

    const uploaded = await uploadBannerBuffer(req.file.buffer);
    if (event.bannerPublicId) {
      await deleteBannerByPublicId(event.bannerPublicId).catch((err) => {
        console.warn('[cloudinary] Failed to delete old banner:', err.message);
      });
    }
    data.bannerUrl = uploaded.url;
    data.bannerPublicId = uploaded.publicId;
  }

  if (req.body.institution !== undefined) {
    data.institution = String(req.body.institution || '').trim().slice(0, 160);
  }

  Object.assign(event, data);
  await event.save();

  res.status(200).json({
    success: true,
    message: 'Event updated successfully.',
    data: { event },
  });
});

/**
 * @route   DELETE /api/events/:id
 * @access  Admin
 * @desc    Delete an event if it has no confirmed registrations
 */
export const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid event ID format.');
  }

  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  const confirmedCount = await Registration.countDocuments({
    event: event._id,
    registrationStatus: 'confirmed',
  });

  if (confirmedCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete event with ${confirmedCount} confirmed registration(s). Mark it as cancelled instead.`
    );
  }

  if (event.bannerPublicId) {
    await deleteBannerByPublicId(event.bannerPublicId).catch((err) => {
      console.warn('[cloudinary] Failed to delete banner on event removal:', err.message);
    });
  }

  await event.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Event deleted successfully.',
  });
});
