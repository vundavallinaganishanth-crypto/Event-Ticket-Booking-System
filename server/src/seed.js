// Creates a demo admin and a few events: `npm run seed`
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDb = require('./config/db');
const User = require('./models/User');
const Event = require('./models/Event');

const day = 86400000;
const at = (days, hour) => { const d = new Date(Date.now() + days * day); d.setHours(hour, 0, 0, 0); return d; };

(async () => {
  await connectDb();
  await User.deleteOne({ email: 'admin@example.com' });
  await User.create({ name: 'Admin', email: 'admin@example.com', password: await bcrypt.hash('admin123', 10), role: 'admin' });
  await Event.deleteMany({ code: { $in: ['NEON-01', 'DEV-02', 'DBY-03', 'HAM-04'] } });
  await Event.insertMany([
    { code: 'NEON-01', name: 'Neon Nights Live', venue: 'Skyline Arena, Mumbai', category: 'concert', date: at(10, 19), price: 1500, seatsAvailable: 120 },
    { code: 'DEV-02', name: 'ShipIt Developer Summit', venue: 'Tech Park Hall, Bengaluru', category: 'conference', date: at(21, 9), price: 3500, seatsAvailable: 60 },
    { code: 'DBY-03', name: 'City Derby: Rovers vs United', venue: 'Eden Stadium, Kolkata', category: 'sports', date: at(5, 18), price: 800, seatsAvailable: 5 },
    { code: 'HAM-04', name: 'Hamlet, Reimagined', venue: 'Royal Opera House, Delhi', category: 'theatre', date: at(14, 20), price: 1200, seatsAvailable: 40 },
  ]);
  console.log('Seeded. Admin login: admin@example.com / admin123');
  process.exit(0);
})();
