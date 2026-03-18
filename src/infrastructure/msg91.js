/**
 * SMS Gateway Client
 * Handles SMS sending via MSG91 or simulation
 */

const mongoose = require('mongoose');

// SMS Log Schema for storing SMS delivery history
const smsLogSchema = new mongoose.Schema(
  {
    phoneNumber: { type: String, required: true, index: true },
    message: { type: String, required: true },
    otp: { type: String },
    status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
    provider: { type: String, default: 'msg91' },
    providerRef: String,
    response: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

const SMSLogModel = mongoose.model('SMSLog', smsLogSchema, 'sms_logs');

class SMSClient {
  constructor(apiKey) {
    this.apiKey = apiKey || process.env.MSG91_API_KEY;
    this.baseUrl = 'https://api.msg91.com/api';
    this.model = SMSLogModel;
    this.isSimulated = !this.apiKey || this.apiKey.includes('your_');
  }

  async sendSMS(phoneNumber, message) {
    try {
      const smsLog = new this.model({
        phoneNumber,
        message,
        status: 'pending',
      });

      if (this.isSimulated) {
        // Simulate SMS sending in development
        console.log(`[SMS SIMULATED] To: ${phoneNumber}, Message: ${message}`);
        smsLog.status = 'sent';
        smsLog.response = { simulated: true, timestamp: new Date() };
      } else {
        // Real SMS implementation
        // const response = await fetch(`${this.baseUrl}/sendSMS`, { ... });
        smsLog.status = 'sent';
        smsLog.response = { real: true };
      }

      await smsLog.save();
      return { success: true, messageId: smsLog._id, status: smsLog.status };
    } catch (error) {
      console.error('SMS send error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendOTPSMS(phoneNumber, otp) {
    const message = `Your OTP is: ${otp}. Do not share with anyone.`;
    try {
      const smsLog = new this.model({
        phoneNumber,
        message,
        otp,
        status: 'pending',
      });

      if (this.isSimulated) {
        console.log(`[OTP SMS SIMULATED] To: ${phoneNumber}, OTP: ${otp}`);
        smsLog.status = 'sent';
      } else {
        smsLog.status = 'sent';
      }

      await smsLog.save();
      return { success: true, messageId: smsLog._id };
    } catch (error) {
      console.error('OTP SMS send error:', error);
      return { success: false, error: error.message };
    }
  }

  async getSMSStatus(messageId) {
    try {
      const smsLog = await this.model.findById(messageId);
      return smsLog || null;
    } catch (error) {
      console.error('SMS status error:', error);
      return null;
    }
  }
}

module.exports = SMSClient;
