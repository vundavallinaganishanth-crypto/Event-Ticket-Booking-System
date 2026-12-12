const request = require('supertest');
const app = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const { makeUser, makeEvent, bearer } = require('./helpers');

const book = (token, id, body) => request(app).post(`/api/events/${id}/book`).set(bearer(token)).send(body);
const seats = async (id) => (await Event.findById(id)).seatsAvailable;

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores the record and reduces seats', async () => {
    const { user, token } = await makeUser();
    const event = await makeEvent({ price: 250, seatsAvailable: 10 });
    const res = await book(token, event._id, { tickets: 3 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tickets: 3, totalPrice: 750, status: 'confirmed' });
    expect(String(res.body.user)).toBe(String(user._id));
    expect(res.body.bookedAt).toBeDefined();
    expect(await seats(event._id)).toBe(7);
  });

  it('keeps the booked price even if the event price changes later', async () => {
    const { token } = await makeUser();
    const event = await makeEvent({ price: 100 });
    const res = await book(token, event._id, { tickets: 2 });
    await Event.updateOne({ _id: event._id }, { price: 999 });
    expect((await Booking.findById(res.body._id)).totalPrice).toBe(200);
  });

  it.each([[0], [-1], [1.5], ['2'], [null], [undefined]])(
    'rejects invalid ticket count %p and leaves seats unchanged', async (tickets) => {
      const { token } = await makeUser();
      const event = await makeEvent();
      const res = await book(token, event._id, { tickets });
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
      expect(await seats(event._id)).toBe(10);
    });

  it('rejects more tickets than seats available', async () => {
    const { token } = await makeUser();
    const event = await makeEvent({ seatsAvailable: 2 });
    const res = await book(token, event._id, { tickets: 3 });
    expect(res.status).toBe(400);
    expect(await seats(event._id)).toBe(2);
  });

  it('allows booking exactly the remaining seats, then reports sold out', async () => {
    const { token } = await makeUser();
    const event = await makeEvent({ seatsAvailable: 2 });
    expect((await book(token, event._id, { tickets: 2 })).status).toBe(201);
    const res = await book(token, event._id, { tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/sold out/i);
  });

  it('rejects booking a past event', async () => {
    const { token } = await makeUser();
    const event = await makeEvent({ date: new Date(Date.now() - 1000) });
    expect((await book(token, event._id, { tickets: 1 })).status).toBe(400);
    expect(await seats(event._id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const { token } = await makeUser();
    expect((await book(token, '64b7f0f2f2f2f2f2f2f2f2f2', { tickets: 1 })).status).toBe(404);
  });

  it('never oversells under concurrent requests', async () => {
    const { token } = await makeUser();
    const event = await makeEvent({ seatsAvailable: 3 });
    const results = await Promise.all(Array.from({ length: 6 }, () => book(token, event._id, { tickets: 1 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(await seats(event._id)).toBe(0);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the logged-in user\'s bookings with event details', async () => {
    const a = await makeUser();
    const b = await makeUser();
    const event = await makeEvent();
    await book(a.token, event._id, { tickets: 1 });
    await book(b.token, event._id, { tickets: 2 });
    const res = await request(app).get('/api/bookings/me').set(bearer(a.token));
    expect(res.body).toHaveLength(1);
    expect(res.body[0].event.name).toBe('Test Event');
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  const cancel = (token, id) => request(app).post(`/api/bookings/${id}/cancel`).set(bearer(token));

  it('cancels, marks cancelled and returns the seats', async () => {
    const { token } = await makeUser();
    const event = await makeEvent({ seatsAvailable: 10 });
    const { body } = await book(token, event._id, { tickets: 4 });
    const res = await cancel(token, body._id);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect(await seats(event._id)).toBe(10);
  });

  it('cannot be cancelled twice, and seats are returned only once', async () => {
    const { token } = await makeUser();
    const event = await makeEvent({ seatsAvailable: 10 });
    const { body } = await book(token, event._id, { tickets: 4 });
    await cancel(token, body._id);
    expect((await cancel(token, body._id)).status).toBe(409);
    expect(await seats(event._id)).toBe(10);
  });

  it('only the booking owner can cancel', async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const event = await makeEvent();
    const { body } = await book(owner.token, event._id, { tickets: 1 });
    expect((await cancel(other.token, body._id)).status).toBe(403);
    expect(await seats(event._id)).toBe(9);
  });

  it('cannot cancel once the event has started', async () => {
    const { user, token } = await makeUser();
    const event = await makeEvent({ date: new Date(Date.now() - 1000), seatsAvailable: 5 });
    const booking = await Booking.create({ user: user._id, event: event._id, tickets: 1, totalPrice: 100 });
    expect((await cancel(token, booking._id)).status).toBe(400);
    expect(await seats(event._id)).toBe(5);
  });

  it('returns 404 for an unknown booking', async () => {
    const { token } = await makeUser();
    expect((await cancel(token, '64b7f0f2f2f2f2f2f2f2f2f2')).status).toBe(404);
  });
});
