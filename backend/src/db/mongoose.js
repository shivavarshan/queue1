const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const logger = require('../utils/logger');

const MAX_RETRIES = 5;
const RETRY_DELAY = 3000; // 3 seconds

const connectDB = async (retryCount = 0) => {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/queue';
  
  logger.info(`Attempting MongoDB connection (attempt ${retryCount + 1}/${MAX_RETRIES})...`);
  logger.info(`MongoDB URI: ${MONGO_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}`);

  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    
    logger.info('✅ MongoDB connected successfully');
    
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err.message);
    });
    
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });
    
    return mongoose.connection;
  } catch (err) {
    logger.error(`❌ MongoDB connection failed: ${err.message}`);
    
    if (retryCount < MAX_RETRIES - 1) {
      logger.info(`Retrying in ${RETRY_DELAY / 1000} seconds...`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      return connectDB(retryCount + 1);
    } else {
      logger.error(`Failed to connect to MongoDB after ${MAX_RETRIES} attempts`);
      logger.error('Please ensure MongoDB is running. Try: net start MongoDB');
      throw err;
    }
  }
};

module.exports = connectDB;


