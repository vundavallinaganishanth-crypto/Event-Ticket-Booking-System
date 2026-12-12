const mongoose = require('mongoose');

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

const eventSchema = new mongoose.Schema(
  {
    // Human-friendly unique code, always stored upper-case (e.g. "RCK-2026")
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { timestamps: true }
);

eventSchema.index({ date: 1 });

const Event = mongoose.model('Event', eventSchema);
Event.CATEGORIES = CATEGORIES;
module.exports = Event;
