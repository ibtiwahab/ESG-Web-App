// config/db.js
// Fixed MongoDB connection without deprecated options

import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    // Connect without deprecated options (Mongoose 6+ handles these automatically)
    await mongoose.connect(process.env.MONGO_URI);
    
    console.log('MongoDB Connected:', mongoose.connection.host);
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    console.error('Stack:', err.stack);
    process.exit(1);
  }
};

export default connectDB;