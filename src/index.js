/**
 * Server Entry Point
 * Starts the Express server and initializes all services
 */

require('dotenv').config();
const { app, server, io, initializeServices, mountRoutes, initializeSocket } = require('./app');

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    console.log('🚀 Starting Unified Communication Server...');

    // Initialize database and services
    await initializeServices();

    // Mount routes after services are ready
    mountRoutes();

    // Initialize Socket.IO handlers
    initializeSocket();

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
      console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`✓ Health check: GET http://localhost:${PORT}/health`);
      console.log(`✓ API docs: Use X-API-Key header for authentication`);
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
const gracefulShutdown = () => {
  console.log('\n✓ Shutting down gracefully...');
  server.close(() => {
    console.log('✓ HTTP server closed');
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('✗ Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('✗ Uncaught Exception:', error);
  gracefulShutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('✗ Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown();
});

// Start the server
startServer();
