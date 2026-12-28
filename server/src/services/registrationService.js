import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { generateTicketCode } from '../utils/ticketCode.js';

export const RESERVATION_TTL_MINUTES = 15;

/**
 * Generates a ticket code guaranteed not to collide with existing records.
 */
export const generateUniqueTicketCode = async (maxAttempts = 8) => {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const code = generateTicketCode();
    const exists = await Registration.exists({ ticketCode: code });
    if (!exists) return code;
  }
  throw new Error('Unable to generate a unique ticket code. Please try again.');
};

/**
 * Releases expired pending paid seat reservations back to Event.reservedCount.
 * Runs lazily before seat allocation so abandoned Razorpay checkouts never
 * permanently lock capacity.
 */
export const releaseExpiredReservations = async (eventId = null) => {
  const now = new Date();
  const query = {
    registrationStatus: 'pending',
    paymentStatus: 'pending',
    reservationExpiresAt: { $ne: null, $lte: now },
    ...(eventId && { event: eventId }),
  };

  const expiredRegistrations = await Registration.find(query).select('_id event');
  if (expiredRegistrations.length === 0) return 0;

  let releasedCount = 0;

  for (const reg of expiredRegistrations) {
    // Atomically transition this registration so concurrent cleanup calls
    // cannot decrement Event.reservedCount twice for the same record.
    const updated = await Registration.findOneAndUpdate(
      {
        _id: reg._id,
        registrationStatus: 'pending',
        paymentStatus: 'pending',
      },
      {
        $set: {
          registrationStatus: 'expired',
          paymentStatus: 'expired',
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
      releasedCount += 1;
    }
  }

  return releasedCount;
};

/**
 * Atomically reserves 1 seat on an event for a pending paid registration.
 * Returns the updated Event document, or null if no seats are available.
 */
export const reserveSeatAtomically = async (eventId) => {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      $expr: {
        $lt: [{ $add: ['$registeredCount', '$reservedCount'] }, '$capacity'],
      },
    },
    { $inc: { reservedCount: 1 } },
    { returnDocument: 'after' }
  );
};

/**
 * Atomically claims 1 confirmed seat on a free event.
 * Returns the updated Event document, or null if sold out.
 */
export const claimFreeSeatAtomically = async (eventId) => {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'published',
      ticketPrice: 0,
      $expr: {
        $lt: [{ $add: ['$registeredCount', '$reservedCount'] }, '$capacity'],
      },
    },
    { $inc: { registeredCount: 1 } },
    { returnDocument: 'after' }
  );
};
