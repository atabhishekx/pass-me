import mongoose from 'mongoose';

const checkInLogSchema = new mongoose.Schema(
  {
    registration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Registration',
      default: null,
    },
    ticketCode: {
      type: String,
      trim: true,
      uppercase: true,
      required: true,
    },
    scanner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    valid: {
      type: Boolean,
      required: true,
    },
    status: {
      type: String,
      enum: ['checked_in', 'already_checked_in', 'not_found', 'not_confirmed'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    attemptedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

checkInLogSchema.index({ attemptedAt: -1 });
checkInLogSchema.index({ ticketCode: 1, attemptedAt: -1 });

export const CheckInLog = mongoose.model('CheckInLog', checkInLogSchema);
