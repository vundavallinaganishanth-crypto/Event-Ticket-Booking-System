const User = require('../src/models/User');
const Event = require('../src/models/Event');
const { signToken } = require('../src/middleware/auth');

let counter = 0;

/** Creates a user directly in the DB and returns { user, token }. */
async function makeUser(role = 'user') {
  counter += 1;
  const user = await User.create({ name: `User ${counter}`, email: `u${counter}@test.com`, password: 'x', role });
  return { user, token: signToken(user) };
}

/** Creates an event 7 days in the future unless overridden. */
function makeEvent(overrides = {}) {
  counter += 1;
  return Event.create({
    code: `EV-${counter}`,
    name: 'Test Event',
    venue: 'Test Venue',
    category: 'concert',
    date: new Date(Date.now() + 7 * 86400000),
    price: 100,
    seatsAvailable: 10,
    ...overrides,
  });
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { makeUser, makeEvent, bearer };
