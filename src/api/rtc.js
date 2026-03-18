/**
 * WebRTC Signaling Routes
 * Handles WebRTC offer/answer signaling endpoints
 * POST /api/v1/rtc/initiate - Initiate a call
 * POST /api/v1/rtc/status - Get call status
 */

const express = require('express');
const router = express.Router();

module.exports = (app, { voiceService }) => {
  // Initiate WebRTC Call
  router.post('/initiate', async (req, res) => {
    try {
      const { initiatorId, recipientId } = req.body;

      if (!initiatorId || !recipientId) {
        return res.status(400).json({ error: 'initiatorId and recipientId are required' });
      }

      const callId = `call-${Date.now()}`;
      const signalingChannel = await voiceService.createSignalingChannel(callId);

      res.json({
        success: true,
        callId,
        initiatorId,
        recipientId,
        timestamp: new Date(),
        // Use Socket.IO namespace for signaling
        socketNamespace: `/rtc/${callId}`,
      });
    } catch (error) {
      console.error('Call initiate error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // End Call
  router.post('/end', async (req, res) => {
    try {
      const { callId } = req.body;

      if (!callId) {
        return res.status(400).json({ error: 'callId is required' });
      }

      res.json({
        success: true,
        message: 'Call ended',
        callId,
      });
    } catch (error) {
      console.error('Call end error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get Call Status
  router.get('/status/:callId', async (req, res) => {
    try {
      const { callId } = req.params;
      const status = voiceService.activeCalls.get(callId);

      if (!status) {
        return res.status(404).json({ error: 'Call not found' });
      }

      res.json({
        success: true,
        callId,
        status,
      });
    } catch (error) {
      console.error('Call status error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
