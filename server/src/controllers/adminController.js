import { CheckInLog } from '../models/CheckInLog.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { User } from '../models/User.js';
import { releaseExpiredReservations } from '../services/registrationService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { extractTicketCode } from '../utils/qr.js';
import { escapeRegex, isValidObjectId } from '../utils/validators.js';

/**
 * @route   GET /api/admin/stats
 * @access  Admin
 * @desc    Real MongoDB-aggregated platform statistics (zero fabricated metrics)
 */
export const getDashboardStats = asyncHandler(async (_req, res) => {
  await releaseExpiredReservations();

  const now = new Date();

  const [
    totalEvents,
    upcomingEvents,
    totalStudents,
    registrationSummary,
    eventBreakdown,
    categoryBreakdown,
  ] = await Promise.all([
    Event.countDocuments(),
    Event.countDocuments({ status: 'published', date: { $gte: now } }),
    User.countDocuments({ role: 'student' }),
    Registration.aggregate([
      {
        $group: {
          _id: null,
          confirmedRegistrations: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'confirmed'] }, 1, 0] },
          },
          checkedInCount: {
            $sum: { $cond: [{ $eq: ['$checkedIn', true] }, 1, 0] },
          },
          pendingPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'pending'] }, 1, 0] },
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'failed'] }, 1, 0] },
          },
          totalRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$registrationStatus', 'confirmed'] },
                    { $eq: ['$paymentStatus', 'paid'] },
                  ],
                },
                '$amountPaid',
                0,
              ],
            },
          },
        },
      },
    ]),
    Registration.aggregate([
      { $match: { registrationStatus: 'confirmed' } },
      {
        $group: {
          _id: '$event',
          registrations: { $sum: 1 },
          checkedIn: { $sum: { $cond: ['$checkedIn', 1, 0] } },
          revenue: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$amountPaid', 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'events',
          localField: '_id',
          foreignField: '_id',
          as: 'event',
        },
      },
      { $unwind: '$event' },
      {
        $project: {
          _id: 0,
          eventId: '$_id',
          title: '$event.title',
          category: '$event.category',
          date: '$event.date',
          capacity: '$event.capacity',
          ticketPrice: '$event.ticketPrice',
          registrations: 1,
          checkedIn: 1,
          revenue: 1,
        },
      },
      { $sort: { revenue: -1, registrations: -1 } },
      { $limit: 10 },
    ]),
    Event.aggregate([
      {
        $group: {
          _id: '$category',
          eventCount: { $sum: 1 },
          totalSeats: { $sum: '$capacity' },
          registeredSeats: { $sum: '$registeredCount' },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          eventCount: 1,
          totalSeats: 1,
          registeredSeats: 1,
        },
      },
      { $sort: { eventCount: -1 } },
    ]),
  ]);

  const summary = registrationSummary[0] || {
    confirmedRegistrations: 0,
    checkedInCount: 0,
    pendingPayments: 0,
    failedPayments: 0,
    totalRevenue: 0,
  };

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalEvents,
        upcomingEvents,
        totalStudents,
        confirmedRegistrations: summary.confirmedRegistrations,
        checkedInCount: summary.checkedInCount,
        pendingPayments: summary.pendingPayments,
        failedPayments: summary.failedPayments,
        totalRevenue: summary.totalRevenue,
        currency: 'INR',
      },
      eventBreakdown,
      categoryBreakdown,
    },
  });
});

/**
 * @route   GET /api/admin/registrations
 * @access  Admin
 * @desc    List all registrations with filtering and search
 */
export const getAllRegistrations = asyncHandler(async (req, res) => {
  const {
    eventId,
    registrationStatus,
    paymentStatus,
    checkedIn,
    q,
    page = '1',
    limit = '20',
  } = req.query;

  const filter = {};

  if (eventId) {
    if (!isValidObjectId(eventId)) {
      throw new ApiError(400, 'Invalid eventId filter.');
    }
    filter.event = eventId;
  }

  if (registrationStatus && registrationStatus !== 'all') {
    filter.registrationStatus = String(registrationStatus).trim().toLowerCase();
  }

  if (paymentStatus && paymentStatus !== 'all') {
    filter.paymentStatus = String(paymentStatus).trim().toLowerCase();
  }

  if (checkedIn === 'true') {
    filter.checkedIn = true;
  } else if (checkedIn === 'false') {
    filter.checkedIn = false;
  }

  if (q && String(q).trim()) {
    const safePattern = new RegExp(escapeRegex(String(q).trim()), 'i');
    const matchingUsers = await User.find({
      $or: [{ name: safePattern }, { email: safePattern }, { studentId: safePattern }],
    }).select('_id');
    const userIds = matchingUsers.map((u) => u._id);

    filter.$or = [
      { ticketCode: safePattern },
      ...(userIds.length ? [{ user: { $in: userIds } }] : []),
    ];
  }

  const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNumber = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const skip = (pageNumber - 1) * limitNumber;

  const [registrations, total] = await Promise.all([
    Registration.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .populate('event', 'title category date venue ticketPrice')
      .populate('user', 'name email department yearOfStudy studentId')
      .populate('checkedInBy', 'name email'),
    Registration.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      registrations,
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
 * Shared ticket lookup + verification helper (supports raw PM-XXXXXXXX or QR JSON payload)
 */
const runTicketVerification = async (rawCode) => {
  const ticketCode = extractTicketCode(rawCode);
  if (!ticketCode) {
    throw new ApiError(
      400,
      'Invalid ticket code or QR payload. Expected format: PM-XXXXXXXX.'
    );
  }

  const ticket = await Registration.findOne({ ticketCode })
    .populate('event', 'title category date venue ticketPrice status institution')
    .populate('user', 'name email department yearOfStudy studentId')
    .populate('checkedInBy', 'name email');

  if (!ticket) {
    return {
      valid: false,
      status: 'not_found',
      message: `No ticket found for code ${ticketCode}.`,
      ticket: null,
    };
  }

  if (ticket.registrationStatus !== 'confirmed') {
    return {
      valid: false,
      status: ticket.registrationStatus,
      message: `Ticket ${ticketCode} is not confirmed (status: ${ticket.registrationStatus}).`,
      ticket,
    };
  }

  if (ticket.checkedIn) {
    const formattedTime = ticket.checkedInAt
      ? new Intl.DateTimeFormat('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'Asia/Kolkata',
        }).format(ticket.checkedInAt) + ' IST'
      : 'an earlier scan';
    return {
      valid: false,
      status: 'already_checked_in',
      message: `Ticket ${ticketCode} was already checked in on ${formattedTime}.`,
      ticket,
    };
  }

  return {
    valid: true,
    status: 'valid',
    message: `Ticket ${ticketCode} is valid and ready for check-in.`,
    ticket,
  };
};

/**
 * @route   GET /api/admin/tickets/verify/:ticketCode
 * @access  Admin
 * @desc    Verify a ticket by URL parameter (manual code lookup)
 */
export const verifyTicketByParam = asyncHandler(async (req, res) => {
  const result = await runTicketVerification(req.params.ticketCode);
  res.status(result.status === 'not_found' ? 404 : 200).json({
    success: result.valid,
    message: result.message,
    data: {
      valid: result.valid,
      status: result.status,
      ticket: result.ticket,
    },
  });
});

/**
 * @route   POST /api/admin/tickets/verify
 * @access  Admin
 * @desc    Verify a ticket from scanned QR JSON payload or manual ticketCode
 */
export const verifyTicketByBody = asyncHandler(async (req, res) => {
  const rawInput = req.body?.qrData || req.body?.ticketCode;
  const result = await runTicketVerification(rawInput);
  res.status(result.status === 'not_found' ? 404 : 200).json({
    success: result.valid,
    message: result.message,
    data: {
      valid: result.valid,
      status: result.status,
      ticket: result.ticket,
    },
  });
});

/**
 * @route   POST /api/admin/tickets/check-in
 * @access  Admin
 * @desc    Atomically check in a valid ticket so duplicate QR scans can NEVER succeed twice
 */
export const checkInTicket = asyncHandler(async (req, res) => {
  const rawInput = req.body?.qrData || req.body?.ticketCode;
  const ticketCode = extractTicketCode(rawInput);

  if (!ticketCode) {
    throw new ApiError(
      400,
      'Invalid ticket code or QR payload. Expected format: PM-XXXXXXXX.'
    );
  }

  // Atomic check-in guard: only ONE concurrent scan can flip checkedIn from false -> true
  const checkedInTicket = await Registration.findOneAndUpdate(
    {
      ticketCode,
      registrationStatus: 'confirmed',
      checkedIn: false,
    },
    {
      $set: {
        checkedIn: true,
        checkedInAt: new Date(),
        checkedInBy: req.user._id,
      },
    },
    { returnDocument: 'after' }
  )
    .populate('event', 'title category date venue ticketPrice')
    .populate('user', 'name email department yearOfStudy studentId')
    .populate('checkedInBy', 'name email');

  if (checkedInTicket) {
    await CheckInLog.create({
      registration: checkedInTicket._id,
      ticketCode,
      scanner: req.user._id,
      valid: true,
      status: 'checked_in',
      message: `Check-in successful for ${checkedInTicket.user?.name || ticketCode}.`,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: `Check-in successful for ${checkedInTicket.user?.name || ticketCode}.`,
      data: {
        status: 'checked_in',
        ticket: checkedInTicket,
      },
    });
  }

  // Determine exact reason the atomic update matched 0 documents
  const existing = await Registration.findOne({ ticketCode })
    .populate('event', 'title category date venue')
    .populate('user', 'name email department yearOfStudy studentId')
    .populate('checkedInBy', 'name email');

  if (!existing) {
    await CheckInLog.create({
      ticketCode,
      scanner: req.user._id,
      valid: false,
      status: 'not_found',
      message: `No ticket found for code ${ticketCode}.`,
    }).catch(() => {});
    throw new ApiError(404, `No ticket found for code ${ticketCode}.`);
  }

  if (existing.checkedIn) {
    await CheckInLog.create({
      registration: existing._id,
      ticketCode,
      scanner: req.user._id,
      valid: false,
      status: 'already_checked_in',
      message: `Duplicate entry blocked: ${ticketCode} was already checked in.`,
    }).catch(() => {});
    return res.status(409).json({
      success: false,
      message: `Duplicate entry blocked: ${ticketCode} was already checked in.`,
      data: {
        status: 'already_checked_in',
        ticket: existing,
      },
    });
  }

  await CheckInLog.create({
    registration: existing._id,
    ticketCode,
    scanner: req.user._id,
    valid: false,
    status: 'not_confirmed',
    message: `Cannot check in ticket ${ticketCode} (status: ${existing.registrationStatus}).`,
  }).catch(() => {});

  return res.status(400).json({
    success: false,
    message: `Cannot check in ticket ${ticketCode} (status: ${existing.registrationStatus}).`,
    data: {
      status: existing.registrationStatus,
      ticket: existing,
    },
  });
});

/**
 * @route   POST /api/admin/reservations/release-expired
 * @access  Admin
 * @desc    Manually trigger cleanup of expired unpaid seat reservations
 */
export const releaseExpired = asyncHandler(async (_req, res) => {
  const releasedCount = await releaseExpiredReservations();
  res.status(200).json({
    success: true,
    message: `Released ${releasedCount} expired reservation(s).`,
    data: { releasedCount },
  });
});
