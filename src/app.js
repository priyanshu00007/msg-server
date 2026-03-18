/**
 * Express Application Entry Point
 * Initializes and configures the Express server with MongoDB
 */

const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
const { requestLogger } = require('./middleware/logger');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');

// Import infrastructure
const DatabaseClient = require('./infrastructure/postgres'); // Now MongoDB
const CacheClient = require('./infrastructure/redis'); // Now MongoDB-based
const SMSClient = require('./infrastructure/msg91');

// Import services
const OTPService = require('./services/otpService');
const MailerService = require('./services/mailerService');
const VoiceService = require('./services/voiceService');

// Import route handlers
const authRoutes = require('./api/auth');
const otpRoutes = require('./api/otp');
const emailRoutes = require('./api/email');
const rtcRoutes = require('./api/rtc');

// Import Socket.IO handler
const SocketServer = require('./realtime/socketServer');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Initialize services
let otpService, mailerService, voiceService, smsClient;

const initializeServices = async () => {
  // Initialize database
  const db = new DatabaseClient();
  await db.connect();
  console.log('✓ MongoDB initialized');

  // Initialize cache client (MongoDB-based)
  const cacheClient = new CacheClient();
  console.log('✓ Cache client initialized');

  // Initialize services
  otpService = new OTPService(cacheClient);
  mailerService = new MailerService();
  voiceService = new VoiceService();
  smsClient = new SMSClient();

  console.log('✓ All services initialized');

  return { db, cacheClient };
};

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);
app.use('/api/', apiLimiter);

// Health check - before service initialization
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Routes - will be mounted after service initialization
const mountRoutes = () => {
  app.use('/api/v1/auth', authLimiter, authRoutes(app));
  app.use('/api/v1/otp', otpRoutes(app, { otpService, smsClient }));
  app.use('/api/v1/email', emailRoutes(app, { mailerService }));
  app.use('/api/v1/rtc', rtcRoutes(app, { voiceService }));
};

// Socket.IO setup
const initializeSocket = () => {
  new SocketServer(io, { voiceService });
};

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
  });
});

module.exports = {
  app,
  server,
  io,
  initializeServices,
  mountRoutes,
  initializeSocket,
};
