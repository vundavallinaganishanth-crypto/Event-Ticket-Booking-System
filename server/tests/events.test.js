const request = require('supertest');
const app = require('../src/app');
const { makeUser, makeEvent, bearer } = require('./helpers');

const payload = (o = {}) => ({
  code: 'ROCK-1', name: 'Rock Fest', venue: 'Main Arena', category: 'concert',
  date: new Date(Date.now() + 86400000).toISOString(), price: 500, seatsAvailable: 100, ...o,
});

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const { token } = await makeUser('admin');
    const res = await request(app).post('/api/events').set(bearer(token)).send(payload());
    expect(res.status).toBe(201);
    expect(res.body.code).toBe('ROCK-1');
  });

  it('forbids normal users', async () => {
    const { token } = await makeUser();
    const res = await request(app).post('/api/events').set(bearer(token)).send(payload());
    expect(res.status).toBe(403);
  });

  it('rejects a duplicate event code with a clear error', async () => {
    const { token } = await makeUser('admin');
    await request(app).post('/api/events').set(bearer(token)).send(payload());
    const res = await request(app).post('/api/events').set(bearer(token)).send(payload({ name: 'Other' }));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code/i);
  });

  it('treats codes case-insensitively', async () => {
    const { token } = await makeUser('admin');
    await request(app).post('/api/events').set(bearer(token)).send(payload());
    const res = await request(app).post('/api/events').set(bearer(token)).send(payload({ code: 'rock-1' }));
    expect(res.status).toBe(409);
  });

  it('rejects missing fields, bad category and negative price', async () => {
    const { token } = await makeUser('admin');
    const send = (b) => request(app).post('/api/events').set(bearer(token)).send(b);
    expect((await send({ name: 'x' })).status).toBe(400);
    expect((await send(payload({ category: 'circus' }))).status).toBe(400);
    expect((await send(payload({ price: -5 }))).status).toBe(400);
    expect((await send(payload({ seatsAvailable: 1.5 }))).status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    const { token } = await makeUser();
    await makeEvent({ name: 'Later', date: new Date(Date.now() + 5 * 86400000) });
    await makeEvent({ name: 'Sooner', date: new Date(Date.now() + 86400000) });
    await makeEvent({ name: 'Past', date: new Date(Date.now() - 86400000) });
    const res = await request(app).get('/api/events').set(bearer(token));
    expect(res.body.map((e) => e.name)).toEqual(['Sooner', 'Later']);
  });
});

describe('GET /api/events/search', () => {
  let token;
  beforeEach(async () => {
    ({ token } = await makeUser());
    await makeEvent({ name: 'Jazz Night', venue: 'Blue Hall', category: 'concert', price: 300 });
    await makeEvent({ name: 'Tech Summit', venue: 'Expo Centre', category: 'conference', price: 2000,
      date: new Date(Date.now() + 30 * 86400000) });
  });
  const search = (q) => request(app).get('/api/events/search').query(q).set(bearer(token));

  it('searches by name (case-insensitive, partial)', async () => {
    expect((await search({ name: 'jazz' })).body).toHaveLength(1);
  });
  it('searches by venue', async () => {
    expect((await search({ venue: 'expo' })).body[0].name).toBe('Tech Summit');
  });
  it('filters by category', async () => {
    expect((await search({ category: 'conference' })).body).toHaveLength(1);
  });
  it('filters by price range', async () => {
    expect((await search({ minPrice: 100, maxPrice: 500 })).body[0].name).toBe('Jazz Night');
  });
  it('filters by date range', async () => {
    const from = new Date(Date.now() + 20 * 86400000).toISOString();
    expect((await search({ from })).body[0].name).toBe('Tech Summit');
  });
  it('does not treat input as a regex', async () => {
    expect((await search({ name: '.*' })).body).toHaveLength(0);
  });
});

describe('PUT/DELETE /api/events/:id', () => {
  it('updates an event (admin)', async () => {
    const { token } = await makeUser('admin');
    const event = await makeEvent();
    const res = await request(app).put(`/api/events/${event._id}`).set(bearer(token)).send({ price: 999 });
    expect(res.body.price).toBe(999);
  });

  it('rejects updating to an existing code', async () => {
    const { token } = await makeUser('admin');
    const a = await makeEvent({ code: 'AAA' });
    await makeEvent({ code: 'BBB' });
    const res = await request(app).put(`/api/events/${a._id}`).set(bearer(token)).send({ code: 'BBB' });
    expect(res.status).toBe(409);
  });

  it('returns 404 for unknown or malformed ids', async () => {
    const { token } = await makeUser('admin');
    expect((await request(app).put('/api/events/not-an-id').set(bearer(token)).send({})).status).toBe(404);
    expect((await request(app).delete('/api/events/64b7f0f2f2f2f2f2f2f2f2f2').set(bearer(token))).status).toBe(404);
  });

  it('deletes an event (admin only)', async () => {
    const admin = await makeUser('admin');
    const user = await makeUser();
    const event = await makeEvent();
    expect((await request(app).delete(`/api/events/${event._id}`).set(bearer(user.token))).status).toBe(403);
    expect((await request(app).delete(`/api/events/${event._id}`).set(bearer(admin.token))).status).toBe(200);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats (admin)', async () => {
    const { token } = await makeUser('admin');
    const event = await makeEvent({ seatsAvailable: 5 });
    const res = await request(app).post(`/api/events/${event._id}/add-seats`).set(bearer(token)).send({ seats: 50 });
    expect(res.body.seatsAvailable).toBe(55);
  });
  it('rejects invalid seat counts and non-admins', async () => {
    const admin = await makeUser('admin');
    const user = await makeUser();
    const event = await makeEvent();
    const url = `/api/events/${event._id}/add-seats`;
    expect((await request(app).post(url).set(bearer(admin.token)).send({ seats: 0 })).status).toBe(400);
    expect((await request(app).post(url).set(bearer(admin.token)).send({ seats: 2.5 })).status).toBe(400);
    expect((await request(app).post(url).set(bearer(user.token)).send({ seats: 5 })).status).toBe(403);
  });
});
