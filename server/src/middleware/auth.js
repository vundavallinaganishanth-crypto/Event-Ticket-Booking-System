const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

const secret = () => process.env.JWT_SECRET || 'dev-secret';

/** Signs a 7-day JWT for the given user. */
const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, secret(), { expiresIn: '7d' });

/** Requires a valid "Authorization: Bearer <token>" header and sets req.user. */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Authentication required');
  let payload;
  try {
    payload = jwt.verify(token, secret());
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, 'User no longer exists');
  req.user = user;
  next();
});

/** Must run after authenticate. */
const requireAdmin = (req, res, next) =>
  req.user.role === 'admin' ? next() : next(new HttpError(403, 'Admin access required'));

module.exports = { signToken, authenticate, requireAdmin };
