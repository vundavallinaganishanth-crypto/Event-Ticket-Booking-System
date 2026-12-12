const mongoose = require('mongoose');

/** Connects to MongoDB using MONGO_URI. */
module.exports = async function connectDb(uri = process.env.MONGO_URI) {
  await mongoose.connect(uri);
  return mongoose.connection;
};
