const router = require('express').Router();
const Event = require('../models/Event');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const validateId = require('../middleware/validateId');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { bookTickets } = require('../services/bookingService');

router.use(authenticate);

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Validates event fields. With partial=true only supplied fields are checked. */
function validateEvent(body, partial = false) {
  const required = ['code', 'name', 'venue', 'category', 'date', 'price', 'seatsAvailable'];
  if (!partial) {
    const missing = required.filter((f) => body[f] === undefined || body[f] === '');
    if (missing.length) throw new HttpError(400, `Missing fields: ${missing.join(', ')}`);
  }
  if (body.category !== undefined && !Event.CATEGORIES.includes(body.category)) {
    throw new HttpError(400, `Category must be one of: ${Event.CATEGORIES.join(', ')}`);
  }
  if (body.date !== undefined && Number.isNaN(new Date(body.date).getTime())) {
    throw new HttpError(400, 'Enter a valid date and time');
  }
  if (body.price !== undefined && !(Number(body.price) >= 0)) {
    throw new HttpError(400, 'Price must be 0 or more');
  }
  if (body.seatsAvailable !== undefined &&
      !(Number.isInteger(Number(body.seatsAvailable)) && Number(body.seatsAvailable) >= 0)) {
    throw new HttpError(400, 'Seats must be a whole number, 0 or more');
  }
}

const pick = (body) => {
  const out = {};
  ['code', 'name', 'venue', 'category', 'date', 'price', 'seatsAvailable'].forEach((f) => {
    if (body[f] !== undefined) out[f] = body[f];
  });
  return out;
};

// Create (admin)
router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  validateEvent(req.body);
  const event = await Event.create(pick(req.body)); // duplicate code -> 409 via error handler
  res.status(201).json(event);
}));

// List upcoming events
router.get('/', asyncHandler(async (req, res) => {
  res.json(await Event.find({ date: { $gt: new Date() } }).sort({ date: 1 }));
}));

// Search upcoming events (declared before /:id routes)
router.get('/search', asyncHandler(async (req, res) => {
  const { name, venue, category, from, to, minPrice, maxPrice } = req.query;
  const filter = { date: { $gt: new Date() } };
  if (name) filter.name = new RegExp(escapeRegex(name), 'i');
  if (venue) filter.venue = new RegExp(escapeRegex(venue), 'i');
  if (category) filter.category = category;
  if (from) filter.date.$gte = new Date(from) > new Date() ? new Date(from) : new Date();
  if (to) filter.date.$lte = new Date(to);
  if (minPrice !== undefined && minPrice !== '') filter.price = { ...filter.price, $gte: Number(minPrice) };
  if (maxPrice !== undefined && maxPrice !== '') filter.price = { ...filter.price, $lte: Number(maxPrice) };
  res.json(await Event.find(filter).sort({ date: 1 }));
}));

// Update (admin)
router.put('/:id', validateId, requireAdmin, asyncHandler(async (req, res) => {
  validateEvent(req.body, true);
  const event = await Event.findByIdAndUpdate(req.params.id, pick(req.body), {
    new: true,
    runValidators: true,
  });
  if (!event) throw new HttpError(404, 'Event not found');
  res.json(event);
}));

// Delete (admin)
router.delete('/:id', validateId, requireAdmin, asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) throw new HttpError(404, 'Event not found');
  res.json({ message: 'Event deleted' });
}));

// Book tickets
router.post('/:id/book', validateId, asyncHandler(async (req, res) => {
  const booking = await bookTickets(req.user._id, req.params.id, req.body.tickets);
  res.status(201).json(booking);
}));

// Add seats (admin)
router.post('/:id/add-seats', validateId, requireAdmin, asyncHandler(async (req, res) => {
  const { seats } = req.body;
  if (!Number.isInteger(seats) || seats < 1) {
    throw new HttpError(400, 'Seats must be a whole number of at least 1');
  }
  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { $inc: { seatsAvailable: seats } },
    { new: true }
  );
  if (!event) throw new HttpError(404, 'Event not found');
  res.json(event);
}));

module.exports = router;
