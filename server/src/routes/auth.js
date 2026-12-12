const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password, adminCode } = req.body;
  if (!name || !email || !password) throw new HttpError(400, 'Name, email and password are required');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Enter a valid email address');
  if (String(password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  if (await User.findOne({ email: email.toLowerCase() })) {
    throw new HttpError(409, 'An account with this email already exists');
  }
  const isAdmin = !!adminCode && adminCode === process.env.ADMIN_CODE;
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role: isAdmin ? 'admin' : 'user',
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, 'Incorrect email or password');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
}));

module.exports = router;
