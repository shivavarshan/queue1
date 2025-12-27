// Load environment variables from root .env file
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./db/mongoose');
const socketServer = require('./sockets');
const statsJob = require('./jobs/stats.job');
const logger = require('./utils/logger');
const config = require('./config');

const PORT = config.PORT || 4000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  path: config.SOCKET_PATH || '/socket.io',
  cors: {
    origin: config.CORS_ORIGIN || config.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Initialize socket handlers
socketServer(io);

// Connect to MongoDB
connectDB()
  .then(() => {
    logger.info('MongoDB connected successfully');
    
    // Start server
    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Socket.io path: ${config.SOCKET_PATH || '/socket.io'}`);
      
      // Start background jobs
      statsJob.startStatsJob();
    });
  })
  .catch((error) => {
    logger.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

module.exports = { app, server, io };

