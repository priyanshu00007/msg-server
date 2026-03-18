/**
 * MongoDB Database Configuration
 * Mongoose connection and models
 */

const mongoose = require('mongoose');

class DatabaseClient {
  constructor(options = {}) {
    this.url = options.url || process.env.MONGODB_URI || 'mongodb://localhost:27017/unified_comm';
    this.options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      ...options,
    };
  }

  async connect() {
    try {
      await mongoose.connect(this.url, this.options);
      console.log('MongoDB connected successfully');
      return mongoose;
    } catch (error) {
      console.error('MongoDB connection failed:', error);
      throw error;
    }
  }

  async disconnect() {
    try {
      await mongoose.disconnect();
      console.log('MongoDB disconnected successfully');
    } catch (error) {
      console.error('MongoDB disconnect failed:', error);
      throw error;
    }
  }

  getConnection() {
    return mongoose;
  }
}

module.exports = DatabaseClient;
