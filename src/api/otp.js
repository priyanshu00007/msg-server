/**
 * OTP API Routes
 * POST /api/v1/otp/send - Send OTP
 * POST /api/v1/otp/verify - Verify OTP
 * GET /api/v1/otp/status/:identifier - Get OTP status
 */

const express = require('express');
const router = express.Router();

module.exports = (app, { otpService, smsClient }) => {
  // Send OTP
  router.post('/send', async (req, res) => {
    try {
      const { identifier, type = 'sms' } = req.body;

      if (!identifier) {
        return res.status(400).json({ error: 'Identifier (phone/email) is required' });
      }

      const result = await otpService.storeOTP(identifier, type);
      
      // Send OTP via SMS or Email
      if (type === 'sms') {
        await smsClient.sendOTPSMS(identifier, result.otp);
      }
      // Email sending would be done by emailService

      res.json({
        success: true,
        message: `OTP sent to ${identifier}`,
        identifier,
        expiresIn: 300, // 5 minutes in seconds
      });
    } catch (error) {
      console.error('OTP send error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Verify OTP
  router.post('/verify', async (req, res) => {
    try {
      const { identifier, otp, type = 'sms' } = req.body;

      if (!identifier || !otp) {
        return res.status(400).json({ error: 'Identifier and OTP are required' });
      }

      const result = await otpService.validateOTP(identifier, otp, type);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.json({ success: true, message: 'OTP verified successfully' });
    } catch (error) {
      console.error('OTP verify error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get OTP Status
  router.get('/status/:identifier', async (req, res) => {
    try {
      const { identifier } = req.params;
      const { type = 'sms' } = req.query;

      const status = await otpService.getOTPStatus(identifier, type);

      if (!status) {
        return res.status(404).json({ error: 'OTP not found' });
      }

      res.json(status);
    } catch (error) {
      console.error('OTP status error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
