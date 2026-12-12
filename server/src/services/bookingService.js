const Event = require('../models/Event');
const Booking = require('../models/Booking');
const HttpError = require('../utils/HttpError');

/**
 * Books tickets for an event.
 * Seats are decremented with one conditional update, so two simultaneous
 * requests can never oversell an event.
 */
async function bookTickets(userId, eventId, tickets) {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new HttpError(400, 'Tickets must be a whole number of at least 1');
  }
  const event = await Event.findById(eventId);
  if (!event) throw new HttpError(404, 'Event not found');
  if (event.date <= new Date()) throw new HttpError(400, 'This event has already started');
  if (tickets > event.seatsAvailable) {
    throw new HttpError(
      400,
      event.seatsAvailable === 0
        ? 'This event is sold out'
        : `Only ${event.seatsAvailable} seat(s) available`
    );
  }

  const updated = await Event.findOneAndUpdate(
    { _id: eventId, date: { $gt: new Date() }, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    { new: true }
  );
  if (!updated) throw new HttpError(409, 'Seats were just taken. Please try again');

  try {
    return await Booking.create({
      user: userId,
      event: eventId,
      tickets,
      totalPrice: updated.price * tickets,
    });
  } catch (err) {
    // Give the seats back if the booking could not be stored
    await Event.updateOne({ _id: eventId }, { $inc: { seatsAvailable: tickets } });
    throw err;
  }
}

/** Cancels a confirmed booking owned by the user, before the event starts. */
async function cancelBooking(userId, bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (String(booking.user) !== String(userId)) {
    throw new HttpError(403, 'You can only cancel your own bookings');
  }
  if (booking.status === 'cancelled') throw new HttpError(409, 'Booking is already cancelled');

  const event = await Event.findById(booking.event);
  if (event && event.date <= new Date()) {
    throw new HttpError(400, 'Cannot cancel after the event has started');
  }

  // Flip the status only if still confirmed, so a double-click cannot refund twice
  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'confirmed' },
    { status: 'cancelled' },
    { new: true }
  );
  if (!cancelled) throw new HttpError(409, 'Booking is already cancelled');
  if (event) await Event.updateOne({ _id: event._id }, { $inc: { seatsAvailable: booking.tickets } });
  return cancelled;
}

module.exports = { bookTickets, cancelBooking };
