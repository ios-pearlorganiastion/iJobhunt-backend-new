const dns = require('node:dns');
const mongoose = require('mongoose');
//db connection
const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('Missing env MONGO_URI');
  }

  if (process.env.MONGO_URI.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
};

module.exports = connectDB;
