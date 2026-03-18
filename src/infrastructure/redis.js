/**
 * MongoDB Cache/Storage Client
 * Handles MongoDB-based caching and data storage
 * Replaces Redis with MongoDB for simplicity
 */

const mongoose = require('mongoose');

// Cache Schema for storing temporary data with TTL
const cacheSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: mongoose.Schema.Types.Mixed,
    expiresAt: { type: Date, default: () => new Date(+new Date() + 5 * 60 * 1000) }, // 5 min default
  },
  { timestamps: true }
);

// Set TTL index to auto-delete expired documents
cacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CacheModel = mongoose.model('Cache', cacheSchema, 'cache');

class CacheClient {
  constructor() {
    this.model = CacheModel;
  }

  async get(key) {
    try {
      const doc = await this.model.findOne({ key });
      if (!doc) return null;
      return doc.value;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async set(key, value, expirySeconds = 300) {
    try {
      const expiresAt = new Date(Date.now() + expirySeconds * 1000);
      await this.model.updateOne(
        { key },
        { key, value, expiresAt },
        { upsert: true }
      );
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }

  async delete(key) {
    try {
      await this.model.deleteOne({ key });
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }

  async flush() {
    try {
      await this.model.deleteMany({});
      return true;
    } catch (error) {
      console.error('Cache flush error:', error);
      return false;
    }
  }
}

module.exports = CacheClient;
