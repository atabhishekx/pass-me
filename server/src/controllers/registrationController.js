import { env } from '../config/env.js';
import { getRazorpayClient, isRazorpayConfigured } from '../config/razorpay.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import {
  isEmailConfigured,
  sendTicketConfirmationEmail,
} from '../services/emailService.js';
import {
  RESERVATION_TTL_MINUTES,
  claimFreeSeatAtomically,
  generateUniqueTicketCode,
  releaseExpiredReservations,
  reserveSeatAtomically,
} from '../services/registrationService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyRazorpaySignature } from '../utils/paymentSignature.js';
import { extractTicketCode, generateQrDataUrl } from '../utils/qr.js';
import { isValidObjectId } from '../utils/validators.js';

/**
 * @route   POST /api/registrations/free
 * @access  Private (Student / Admin)
 * @desc    Atomically register for a free event and issue a PM-XXXXXXXX QR ticket
 */
export const registerForFreeEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.body || {};

  if (!isValidObjectId(eventId)) {
    throw new ApiError(400, 'Please provide a valid eventId.');
  }

  await releaseExpiredReservations(eventId);

  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (event.status !== 'published') {
    throw new ApiError(400, 'This event is not currently open for registration.');
  }

  if (event.ticketPrice > 0) {
    throw new ApiError(
      400,
      'This is a paid event. Use /api/payments/create-order to complete payment.'
    );
  }

  const existing = await Registration.findOne({
    event: event._id,
    user: req.user._id,
    registrationStatus: { $in: ['pending', 'confirmed'] },
  });

  if (existing) {
    throw new ApiError(409, 'You are already registered for this event.');
  }

  // Atomic check + increment guarantees no overbooking even under concurrent bursts
  const reservedEvent = await claimFreeSeatAtomically(event._id);
  if (!reservedEvent) {
    throw new ApiError(409, 'Sorry, this event has reached maximum capacity.');
  }

  try {
    const ticketCode = await generateUniqueTicketCode();
    const qrDataUrl = await generateQrDataUrl({
      ticketCode,
      eventId: event._id,
      userId: req.user._id,
    });

    const registration = await Registration.create({
      event: event._id,
      user: req.user._id,
      ticketCode,
      qrDataUrl,
      registrationStatus: 'confirmed',
      paymentStatus: 'free',
      amountPaid: 0,
      currency: 'INR',
    });

    await registration.populate([
      { path: 'event', select: 'title category date venue bannerUrl ticketPrice institution organizerName' },
      { path: 'user', select: 'name email department yearOfStudy studentId' },
    ]);

    // Non-blocking HTML QR confirmation email
    sendTicketConfirmationEmail({
      ticket: registration,
      event: registration.event,
      user: registration.user,
    }).catch((mailErr) => {
      console.warn('[email] Failed to send free ticket email:', mailErr.message);
    });

    res.status(201).json({
      success: true,
      message: 'Registration confirmed! Your QR ticket is ready.',
      data: {
        ticket: registration,
      },
    });
  } catch (err) {
    // Roll back the claimed seat if ticket creation fails (e.g., race duplicate key)
    await Event.updateOne(
      { _id: event._id, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );

    if (err.code === 11000) {
      throw new ApiError(409, 'You are already registered for this event.');
    }
    throw err;
  }
});

/**
 * @route   POST /api/payments/create-order
 * @access  Private (Student / Admin)
 * @desc    Reserve 1 seat atomically and create a Razorpay Test Mode order
 */
export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { eventId } = req.body || {};

  if (!isValidObjectId(eventId)) {
    throw new ApiError(400, 'Please provide a valid eventId.');
  }

  if (!isRazorpayConfigured) {
    throw new ApiError(
      503,
      'Razorpay is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.'
    );
  }

  await releaseExpiredReservations(eventId);

  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (event.status !== 'published') {
    throw new ApiError(400, 'This event is not currently open for registration.');
  }

  if (event.ticketPrice <= 0) {
    throw new ApiError(
      400,
      'This event is free. Use /api/registrations/free for instant ticket issuance.'
    );
  }

  const existing = await Registration.findOne({
    event: event._id,
    user: req.user._id,
    registrationStatus: { $in: ['pending', 'confirmed'] },
  });

  if (existing) {
    if (existing.registrationStatus === 'confirmed') {
      throw new ApiError(409, 'You already have a confirmed ticket for this event.');
    }
    // Return the active pending order so the user can finish checkout cleanly
    return res.status(200).json({
      success: true,
      message: 'Resuming your existing pending payment reservation.',
      data: {
        orderId: existing.razorpayOrderId,
        amount: Math.round(event.ticketPrice * 100),
        currency: 'INR',
        keyId: env.razorpay.keyId,
        registrationId: existing._id,
        reservationExpiresAt: existing.reservationExpiresAt,
        event: {
          _id: event._id,
          title: event.title,
          ticketPrice: event.ticketPrice,
          venue: event.venue,
          date: event.date,
        },
      },
    });
  }

  const reservedEvent = await reserveSeatAtomically(event._id);
  if (!reservedEvent) {
    throw new ApiError(409, 'Sorry, no seats are currently available for this event.');
  }

  let registration = null;
  try {
    const amountInPaise = Math.round(event.ticketPrice * 100);
    const razorpay = getRazorpayClient();

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `pm_${event._id.toString().slice(-6)}_${Date.now().toString(36)}`,
      notes: {
        app: env.appName,
        eventId: event._id.toString(),
        userId: req.user._id.toString(),
        eventTitle: event.title.slice(0, 80),
      },
    });

    const reservationExpiresAt = new Date(
      Date.now() + RESERVATION_TTL_MINUTES * 60 * 1000
    );

    registration = await Registration.create({
      event: event._id,
      user: req.user._id,
      registrationStatus: 'pending',
      paymentStatus: 'pending',
      amountPaid: event.ticketPrice,
      currency: 'INR',
      razorpayOrderId: order.id,
      reservationExpiresAt,
    });

    return res.status(201).json({
      success: true,
      message: 'Seat reserved and payment order created.',
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: env.razorpay.keyId,
        registrationId: registration._id,
        reservationExpiresAt,
        event: {
          _id: event._id,
          title: event.title,
          ticketPrice: event.ticketPrice,
          venue: event.venue,
          date: event.date,
        },
      },
    });
  } catch (err) {
    // Always roll back the seat reservation if Razorpay or DB creation fails
    await Event.updateOne(
      { _id: event._id, reservedCount: { $gt: 0 } },
      { $inc: { reservedCount: -1 } }
    );

    if (registration) {
      await Registration.deleteOne({ _id: registration._id }).catch(() => {});
    }

    if (err.code === 11000) {
      throw new ApiError(409, 'You already have an active reservation for this event.');
    }
    throw err;
  }
});

/**
 * @route   POST /api/payments/verify
 * @access  Private (Student / Admin)
 * @desc    Verify Razorpay HMAC-SHA256 signature on backend and issue QR ticket
 */
export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    req.body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(
      400,
      'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.'
    );
  }

  if (!isRazorpayConfigured) {
    throw new ApiError(503, 'Razorpay is not configured on the server.');
  }

  const registration = await Registration.findOne({
    razorpayOrderId: razorpay_order_id,
  });

  if (!registration) {
    throw new ApiError(404, 'No registration found for this Razorpay order.');
  }

  // Prevent another user from verifying someone else's order
  if (
    registration.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to verify this payment.');
  }

  // Idempotency: if already confirmed with the same payment ID, return existing ticket
  if (
    registration.registrationStatus === 'confirmed' &&
    registration.paymentStatus === 'paid' &&
    registration.razorpayPaymentId === razorpay_payment_id
  ) {
    await registration.populate([
      { path: 'event', select: 'title category date venue bannerUrl ticketPrice institution' },
      { path: 'user', select: 'name email department yearOfStudy studentId' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Payment already verified. Returning your confirmed ticket.',
      data: { ticket: registration },
    });
  }

  if (registration.registrationStatus === 'confirmed') {
    throw new ApiError(409, 'This order has already been verified with another payment ID.');
  }

  const isSignatureValid = verifyRazorpaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    secret: env.razorpay.keySecret,
  });

  if (!isSignatureValid) {
    // Do NOT trust client-claimed payment success
    if (registration.registrationStatus === 'pending') {
      const failed = await Registration.findOneAndUpdate(
        { _id: registration._id, registrationStatus: 'pending' },
        {
          $set: {
            registrationStatus: 'cancelled',
            paymentStatus: 'failed',
            reservationExpiresAt: null,
          },
        },
        { returnDocument: 'after' }
      );
      if (failed) {
        await Event.updateOne(
          { _id: failed.event, reservedCount: { $gt: 0 } },
          { $inc: { reservedCount: -1 } }
        );
      }
    }
    throw new ApiError(400, 'Payment signature verification failed.');
  }

  // Ensure the same payment ID isn't reused on another registration
  const existingPayment = await Registration.findOne({
    razorpayPaymentId: razorpay_payment_id,
    _id: { $ne: registration._id },
  });
  if (existingPayment) {
    throw new ApiError(409, 'This payment ID has already been used.');
  }

  const ticketCode = await generateUniqueTicketCode();
  const qrDataUrl = await generateQrDataUrl({
    ticketCode,
    eventId: registration.event,
    userId: registration.user,
  });

  const previousStatus = registration.registrationStatus;

  // Atomically transition pending -> confirmed so concurrent verify requests
  // can never double-increment Event.registeredCount.
  const confirmed = await Registration.findOneAndUpdate(
    {
      _id: registration._id,
      registrationStatus: { $in: ['pending', 'expired'] },
    },
    {
      $set: {
        ticketCode,
        qrDataUrl,
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        reservationExpiresAt: null,
      },
    },
    { returnDocument: 'after' }
  );

  if (!confirmed) {
    throw new ApiError(
      409,
      'This order cannot be verified because it is no longer pending.'
    );
  }

  if (previousStatus === 'pending') {
    await Event.updateOne(
      { _id: confirmed.event },
      { $inc: { registeredCount: 1, reservedCount: -1 } }
    );
  } else {
    // Late payment for an expired reservation still gets a confirmed seat count update
    await Event.updateOne(
      { _id: confirmed.event },
      { $inc: { registeredCount: 1 } }
    );
  }

  await confirmed.populate([
    { path: 'event', select: 'title category date venue bannerUrl ticketPrice institution organizerName' },
    { path: 'user', select: 'name email department yearOfStudy studentId' },
  ]);

  // Non-blocking HTML QR confirmation email
  sendTicketConfirmationEmail({
    ticket: confirmed,
    event: confirmed.event,
    user: confirmed.user,
  }).catch((mailErr) => {
    console.warn('[email] Failed to send paid ticket email:', mailErr.message);
  });

  return res.status(200).json({
    success: true,
    message: 'Payment verified! Your QR pass is ready.',
    data: {
      ticket: confirmed,
    },
  });
});

/**
 * @route   POST /api/payments/fail
 * @access  Private (Student / Admin)
 * @desc    Mark a pending Razorpay order as failed/cancelled and release its reserved seat
 */
export const markPaymentFailed = asyncHandler(async (req, res) => {
  const { razorpay_order_id } = req.body || {};

  if (!razorpay_order_id) {
    throw new ApiError(400, 'razorpay_order_id is required.');
  }

  const registration = await Registration.findOne({
    razorpayOrderId: razorpay_order_id,
  });

  if (!registration) {
    throw new ApiError(404, 'No registration found for this Razorpay order.');
  }

  if (
    registration.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to update this payment.');
  }

  if (registration.registrationStatus === 'confirmed') {
    throw new ApiError(409, 'Cannot mark an already confirmed payment as failed.');
  }

  const updated = await Registration.findOneAndUpdate(
    { _id: registration._id, registrationStatus: 'pending' },
    {
      $set: {
        registrationStatus: 'cancelled',
        paymentStatus: 'failed',
        reservationExpiresAt: null,
      },
    },
    { returnDocument: 'after' }
  );

  if (updated) {
    await Event.updateOne(
      { _id: updated.event, reservedCount: { $gt: 0 } },
      { $inc: { reservedCount: -1 } }
    );
  }

  res.status(200).json({
    success: true,
    message: 'Pending payment released and seat returned to pool.',
  });
});

/**
 * @route   GET /api/tickets/my
 * @access  Private
 * @desc    List authenticated user's registrations and QR tickets
 */
export const getMyTickets = asyncHandler(async (req, res) => {
  await releaseExpiredReservations();

  const tickets = await Registration.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate(
      'event',
      'title category date venue bannerUrl ticketPrice status institution organizerName'
    );

  res.status(200).json({
    success: true,
    data: {
      tickets,
      count: tickets.length,
    },
  });
});

/**
 * @route   GET /api/tickets/:ticketCode
 * @access  Private (Ticket owner or Admin)
 * @desc    Fetch a single ticket by PM-XXXXXXXX code
 */
export const getTicketByCode = asyncHandler(async (req, res) => {
  const code = extractTicketCode(req.params.ticketCode);
  if (!code) {
    throw new ApiError(400, 'Invalid ticket code format. Expected PM-XXXXXXXX.');
  }

  const ticket = await Registration.findOne({ ticketCode: code })
    .populate(
      'event',
      'title category date venue bannerUrl ticketPrice status institution organizerName'
    )
    .populate('user', 'name email department yearOfStudy studentId');

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found.');
  }

  if (
    ticket.user._id.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to view this ticket.');
  }

  res.status(200).json({
    success: true,
    data: { ticket },
  });
});

/**
 * @route   POST /api/tickets/:ticketCode/email
 * @access  Private (Ticket owner or Admin)
 * @desc    Send or resend the HTML QR pass email for a confirmed ticket
 */
export const resendTicketEmail = asyncHandler(async (req, res) => {
  if (!isEmailConfigured) {
    throw new ApiError(
      503,
      'Email service is not configured yet. Add EMAIL_USER and EMAIL_PASS (Gmail App Password) on the server.'
    );
  }

  const code = extractTicketCode(req.params.ticketCode);
  if (!code) {
    throw new ApiError(400, 'Invalid ticket code format. Expected PM-XXXXXXXX.');
  }

  const ticket = await Registration.findOne({ ticketCode: code })
    .populate(
      'event',
      'title category date venue bannerUrl ticketPrice status institution organizerName'
    )
    .populate('user', 'name email department yearOfStudy studentId');

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found.');
  }

  if (
    ticket.user._id.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to email this ticket.');
  }

  if (ticket.registrationStatus !== 'confirmed') {
    throw new ApiError(400, 'Only confirmed tickets can be emailed.');
  }

  await sendTicketConfirmationEmail({
    ticket,
    event: ticket.event,
    user: ticket.user,
  });

  res.status(200).json({
    success: true,
    message: `QR pass emailed to ${ticket.user.email}.`,
  });
});

const CANCEL_CUTOFF_HOURS = 72;
const CANCEL_CUTOFF_MS = CANCEL_CUTOFF_HOURS * 60 * 60 * 1000;

/**
 * @route   POST /api/tickets/:ticketCode/cancel
 * @access  Private (Ticket owner or Admin)
 * @desc    Cancel enrollment at least 72 hours before event start and release the seat
 */
export const cancelEnrollment = asyncHandler(async (req, res) => {
  const code = extractTicketCode(req.params.ticketCode);
  if (!code) {
    throw new ApiError(400, 'Invalid ticket code format. Expected PM-XXXXXXXX.');
  }

  const ticket = await Registration.findOne({ ticketCode: code }).populate(
    'event',
    'title date venue ticketPrice'
  );

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found.');
  }

  if (
    ticket.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to cancel this enrollment.');
  }

  if (ticket.checkedIn) {
    throw new ApiError(409, 'Cannot cancel a ticket that has already been checked in.');
  }

  if (ticket.registrationStatus !== 'confirmed') {
    throw new ApiError(
      400,
      `Enrollment cannot be cancelled (current status: ${ticket.registrationStatus}).`
    );
  }

  const eventDate = ticket.event?.date ? new Date(ticket.event.date) : null;
  if (!eventDate || eventDate.getTime() - Date.now() < CANCEL_CUTOFF_MS) {
    throw new ApiError(
      400,
      `Enrollment can only be cancelled at least ${CANCEL_CUTOFF_HOURS} hours before the event starts.`
    );
  }

  const nextPaymentStatus =
    ticket.paymentStatus === 'paid' ? 'refunded' : ticket.paymentStatus;

  const cancelled = await Registration.findOneAndUpdate(
    {
      _id: ticket._id,
      registrationStatus: 'confirmed',
      checkedIn: false,
    },
    {
      $set: {
        registrationStatus: 'cancelled',
        paymentStatus: nextPaymentStatus,
      },
    },
    { returnDocument: 'after' }
  );

  if (!cancelled) {
    throw new ApiError(409, 'Enrollment could not be cancelled because its status changed.');
  }

  await Event.updateOne(
    { _id: cancelled.event, registeredCount: { $gt: 0 } },
    { $inc: { registeredCount: -1 } }
  );

  res.status(200).json({
    success: true,
    message:
      ticket.paymentStatus === 'paid'
        ? `Enrollment cancelled for ${code}. Seat released and refund marked for processing.`
        : `Enrollment cancelled for ${code}. Your seat has been released.`,
    data: { ticket: cancelled },
  });
});
