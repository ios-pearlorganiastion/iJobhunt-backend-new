const mongoose = require('mongoose');
//db connection
const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('Missing env MONGO_URI');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
};

module.exports = connectDB;
