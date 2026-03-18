/**
 * Mailer Service
 * Handles Nodemailer transport setup and email sending
 * Stores email logs in MongoDB
 */

const nodemailer = require('nodemailer');
const mongoose = require('mongoose');

// Email Log Schema
const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, index: true },
    subject: { type: String, required: true },
    html: String,
    text: String,
    status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
    messageId: String,
    response: mongoose.Schema.Types.Mixed,
    error: String,
  },
  { timestamps: true }
);

const EmailLogModel = mongoose.model('EmailLog', emailLogSchema, 'email_logs');

class MailerService {
  constructor() {
    this.model = EmailLogModel;
    this.transporter = this.initializeTransporter();
  }

  initializeTransporter() {
    if (process.env.SMTP_USER && !process.env.SMTP_USER.includes('your-')) {
      // Real SMTP configuration
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });
    } else {
      // Test account for development
      console.log('[NODEMAILER] Using test mode. Emails will be simulated.');
      return null; // Will use simulation
    }
  }

  async sendEmail(to, subject, html, text) {
    try {
      const emailLog = new this.model({
        to,
        subject,
        html,
        text,
        status: 'pending',
      });

      if (this.transporter) {
        // Real email sending
        const info = await this.transporter.sendMail({
          from: process.env.SMTP_FROM || 'noreply@unified-comm.com',
          to,
          subject,
          html,
          text,
        });
        emailLog.status = 'sent';
        emailLog.messageId = info.messageId;
        emailLog.response = info;
      } else {
        // Simulated email in development
        console.log(`[EMAIL SIMULATED] To: ${to}, Subject: ${subject}`);
        emailLog.status = 'sent';
        emailLog.messageId = `simulated-${Date.now()}`;
        emailLog.response = { simulated: true, timestamp: new Date() };
      }

      await emailLog.save();
      return emailLog;
    } catch (error) {
      console.error('Email send error:', error);
      await this.model.updateOne(
        { to, subject },
        { status: 'failed', error: error.message },
        { upsert: true }
      );
      throw error;
    }
  }

  async sendOTPEmail(to, otp) {
    const subject = 'Your OTP for Unified Communication';
    const html = `
      <h2>OTP Verification</h2>
      <p>Your One-Time Password (OTP) is:</p>
      <h1>${otp}</h1>
      <p>This OTP is valid for 5 minutes.</p>
      <p>Do not share this OTP with anyone.</p>
    `;
    const text = `Your OTP is: ${otp}. Valid for 5 minutes.`;
    return this.sendEmail(to, subject, html, text);
  }

  async getEmailStatus(messageId) {
    try {
      const emailLog = await this.model.findOne({ messageId });
      return emailLog || null;
    } catch (error) {
      console.error('Email status error:', error);
      return null;
    }
  }
}

module.exports = MailerService;
