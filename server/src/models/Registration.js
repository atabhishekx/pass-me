import mongoose from 'mongoose';
import { TICKET_CODE_REGEX } from '../utils/ticketCode.js';

const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ticketCode: {
      type: String,
      trim: true,
      uppercase: true,
      match: [TICKET_CODE_REGEX, 'Ticket code must match format PM-XXXXXXXX.'],
      unique: true,
      sparse: true,
    },
    qrDataUrl: {
      type: String,
      default: '',
    },
    registrationStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'expired'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['free', 'pending', 'paid', 'failed', 'refunded', 'expired'],
      default: 'pending',
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: [0, 'Amount paid cannot be negative.'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    razorpaySignature: {
      type: String,
      trim: true,
      select: false,
    },
    // Expiration timestamp for unpaid seat reservations (Phase 2)
    reservationExpiresAt: {
      type: Date,
      default: null,
    },
    // Gate check-in state (Phase 2)
    checkedIn: {
      type: Boolean,
      default: false,
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.razorpaySignature;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate active (pending or confirmed) registrations for the same user & event.
// Failed/expired attempts do not block a student from retrying later.
registrationSchema.index(
  { event: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      registrationStatus: { $in: ['pending', 'confirmed'] },
    },
  }
);

registrationSchema.index({ user: 1, createdAt: -1 });
registrationSchema.index({ event: 1, registrationStatus: 1, checkedIn: 1 });
registrationSchema.index({ reservationExpiresAt: 1, registrationStatus: 1 });

export const Registration = mongoose.model('Registration', registrationSchema);
