const mongoose = require('mongoose');
const HttpError = require('../utils/HttpError');

/** Rejects malformed ObjectIds with a 404 so lookups never throw CastErrors. */
module.exports = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : next(new HttpError(404, 'Not found'));
