const request = require('supertest');
const app = require('../src/app');

const valid = { name: 'Asha', email: 'asha@test.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('registers a user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({ email: 'asha@test.com', role: 'user' });
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects a duplicate email', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app).post('/api/auth/register').send(valid);
    expect(res.status).toBe(409);
  });

  it.each([
    [{ ...valid, email: 'nope' }],
    [{ ...valid, password: '123' }],
    [{ email: valid.email, password: valid.password }],
  ])('rejects invalid input %#', async (body) => {
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
  });

  it('makes the user an admin only with the right admin code', async () => {
    const good = await request(app).post('/api/auth/register').send({ ...valid, adminCode: 'admin-code' });
    expect(good.body.user.role).toBe('admin');
    const bad = await request(app).post('/api/auth/register')
      .send({ ...valid, email: 'b@test.com', adminCode: 'wrong' });
    expect(bad.body.user.role).toBe('user');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => request(app).post('/api/auth/register').send(valid));

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: valid.email, password: valid.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects a wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: valid.email, password: 'bad-pass' });
    expect(res.status).toBe(401);
  });

  it('rejects missing fields', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('protected routes', () => {
  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });
  it('returns 401 with a bad token', async () => {
    const res = await request(app).get('/api/events').set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
  });
});
