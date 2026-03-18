/**
 * Authentication API Routes
 * Handles API Key & JWT Validation
 * GET /api/v1/auth/validate - Validate requests
 */

const express = require('express');
const router = express.Router();

module.exports = (app) => {
  // Validate API Key
  router.post('/validate-key', (req, res) => {
    try {
      const apiKey = req.headers['x-api-key'];
      const validKey = process.env.API_KEY || 'your-api-key-here';

      if (!apiKey) {
        return res.status(401).json({ error: 'API Key is required' });
      }

      if (apiKey !== validKey) {
        return res.status(401).json({ error: 'Invalid API Key' });
      }

      res.json({ success: true, message: 'API Key is valid' });
    } catch (error) {
      console.error('API Key validation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Middleware to validate API Key
  router.use((req, res, next) => {
    const apiKey = req.headers['x-api-key'];
    const validKey = process.env.API_KEY || 'your-api-key-here';

    if (!apiKey) {
      return res.status(401).json({ error: 'API Key is required in X-API-Key header' });
    }

    if (apiKey !== validKey) {
      return res.status(401).json({ error: 'Invalid API Key' });
    }

    next();
  });

  return router;
};
