import mongoose from 'mongoose';
import { EVENT_CATEGORIES } from '../utils/validators.js';

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required.'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters.'],
      maxlength: [120, 'Title cannot exceed 120 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required.'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters.'],
      maxlength: [3000, 'Description cannot exceed 3000 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required.'],
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Invalid event category.',
      },
      lowercase: true,
      trim: true,
    },
    bannerUrl: {
      type: String,
      trim: true,
      default: '',
    },
    bannerPublicId: {
      type: String,
      trim: true,
      default: '',
    },
    date: {
      type: Date,
      required: [true, 'Event date and time is required.'],
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required.'],
      trim: true,
      minlength: [2, 'Venue must be at least 2 characters.'],
      maxlength: [160, 'Venue cannot exceed 160 characters.'],
    },
    ticketPrice: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Ticket price cannot be negative.'],
      max: [100000, 'Ticket price cannot exceed 100000 INR.'],
    },
    capacity: {
      type: Number,
      required: [true, 'Event capacity is required.'],
      min: [1, 'Capacity must be at least 1.'],
      max: [100000, 'Capacity cannot exceed 100000.'],
      validate: {
        validator: Number.isInteger,
        message: 'Capacity must be an integer.',
      },
    },
    // Confirmed registrations (free instant + verified paid)
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative.'],
    },
    // Temporary holds for in-flight Razorpay checkouts (used in Phase 2 concurrency control)
    reservedCount: {
      type: Number,
      default: 0,
      min: [0, 'Reserved count cannot be negative.'],
    },
    organizerName: {
      type: String,
      trim: true,
      maxlength: [120, 'Organizer name cannot exceed 120 characters.'],
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    institution: {
      type: String,
      trim: true,
      maxlength: [160, 'Institution name cannot exceed 160 characters.'],
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'cancelled', 'completed'],
      default: 'published',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

eventSchema.virtual('availableSeats').get(function getAvailableSeats() {
  return Math.max(0, this.capacity - this.registeredCount - this.reservedCount);
});

eventSchema.virtual('isFree').get(function getIsFree() {
  return this.ticketPrice === 0;
});

eventSchema.index({ status: 1, date: 1 });
eventSchema.index({ category: 1, status: 1, date: 1 });
eventSchema.index({ createdBy: 1, createdAt: -1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text' });

export const Event = mongoose.model('Event', eventSchema);
