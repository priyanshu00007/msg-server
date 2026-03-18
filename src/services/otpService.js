/**
 * OTP Service
 * Handles random generation, validation, and MongoDB storage logic
 */

const mongoose = require('mongoose');

// OTP Schema
const otpSchema = new mongoose.Schema(
  {
    identifier: { type: String, required: true, index: true }, // Phone or Email
    otp: { type: String, required: true },
    type: { type: String, enum: ['sms', 'email'], default: 'sms' },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    verified: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// TTL Index for auto-deletion
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const OTPModel = mongoose.model('OTP', otpSchema, 'otps');

class OTPService {
  constructor(cacheClient) {
    this.cache = cacheClient;
    this.model = OTPModel;
  }

  generateOTP(length = 6) {
    return Math.floor(Math.random() * Math.pow(10, length))
      .toString()
      .padStart(length, '0');
  }

  async storeOTP(identifier, type = 'sms', expiryMinutes = 5) {
    try {
      const otp = this.generateOTP(6);
      const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

      // Store in MongoDB
      await this.model.updateOne(
        { identifier, type },
        {
          identifier,
          otp,
          type,
          expiresAt,
          attempts: 0,
          verified: false,
        },
        { upsert: true }
      );

      return { success: true, otp, identifier, expiresAt };
    } catch (error) {
      console.error('OTP store error:', error);
      throw error;
    }
  }

  async validateOTP(identifier, otp, type = 'sms') {
    try {
      const otpDoc = await this.model.findOne({
        identifier,
        type,
        verified: false,
      });

      if (!otpDoc) {
        return { success: false, message: 'OTP not found or already verified' };
      }

      if (new Date() > otpDoc.expiresAt) {
        return { success: false, message: 'OTP expired' };
      }

      if (otpDoc.attempts >= otpDoc.maxAttempts) {
        return { success: false, message: 'Maximum attempts exceeded' };
      }

      if (otpDoc.otp !== otp) {
        otpDoc.attempts += 1;
        await otpDoc.save();
        return { success: false, message: 'Invalid OTP', attempts: otpDoc.attempts };
      }

      // Mark as verified
      otpDoc.verified = true;
      await otpDoc.save();

      return { success: true, message: 'OTP verified successfully' };
    } catch (error) {
      console.error('OTP validate error:', error);
      throw error;
    }
  }

  async getOTPStatus(identifier, type = 'sms') {
    try {
      const otpDoc = await this.model.findOne({
        identifier,
        type,
        verified: false,
      });

      if (!otpDoc) return null;

      return {
        identifier,
        type,
        verified: otpDoc.verified,
        attempts: otpDoc.attempts,
        maxAttempts: otpDoc.maxAttempts,
        expiresAt: otpDoc.expiresAt,
      };
    } catch (error) {
      console.error('OTP status error:', error);
      return null;
    }
  }
}

module.exports = OTPService;
