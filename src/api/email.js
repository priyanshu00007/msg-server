/**
 * Email API Routes
 * POST /api/v1/email/send - Send email
 * GET /api/v1/email/status/:messageId - Get email status
 */

const express = require('express');
const router = express.Router();

module.exports = (app, { mailerService }) => {
  // Send Email
  router.post('/send', async (req, res) => {
    try {
      const { to, subject, html, text } = req.body;

      if (!to || !subject) {
        return res.status(400).json({ error: 'To and Subject are required' });
      }

      const result = await mailerService.sendEmail(to, subject, html || text, text);

      res.json({
        success: true,
        message: 'Email sent successfully',
        messageId: result.messageId,
      });
    } catch (error) {
      console.error('Email send error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Send Email with OTP
  router.post('/send-otp', async (req, res) => {
    try {
      const { to, otp } = req.body;

      if (!to || !otp) {
        return res.status(400).json({ error: 'Email and OTP are required' });
      }

      const result = await mailerService.sendOTPEmail(to, otp);

      res.json({
        success: true,
        message: 'OTP email sent successfully',
        messageId: result.messageId,
      });
    } catch (error) {
      console.error('OTP email send error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get Email Status
  router.get('/status/:messageId', async (req, res) => {
    try {
      const { messageId } = req.params;
      const status = await mailerService.getEmailStatus(messageId);

      if (!status) {
        return res.status(404).json({ error: 'Email not found' });
      }

      res.json(status);
    } catch (error) {
      console.error('Email status error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
