const router = require('express').Router();
const Booking = require('../models/Booking');
const asyncHandler = require('../utils/asyncHandler');
const validateId = require('../middleware/validateId');
const { authenticate } = require('../middleware/auth');
const { cancelBooking } = require('../services/bookingService');

router.use(authenticate);

// The logged-in user's bookings, newest first
router.get('/me', asyncHandler(async (req, res) => {
  res.json(await Booking.find({ user: req.user._id }).populate('event').sort({ bookedAt: -1 }));
}));

router.post('/:id/cancel', validateId, asyncHandler(async (req, res) => {
  res.json(await cancelBooking(req.user._id, req.params.id));
}));

module.exports = router;
