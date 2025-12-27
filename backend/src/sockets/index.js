const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const ticketService = require('../services/ticket.service');
const queueService = require('../services/queue.service');
const logger = require('../utils/logger');

// Import socket handlers
const mentorHandlers = require('./handlers/mentor.handlers');
const adminHandlers = require('./handlers/admin.handlers');

/**
 * Initialize Socket.io server with authentication and room management
 */
const initializeSocketServer = (io) => {
  // Initialize queue service with io instance
  queueService.initialize(io);
  
  // Socket authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || 
                   socket.handshake.headers?.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      
      // Verify JWT
      const decoded = jwt.verify(token, config.JWT_SECRET);
      
      // Get user from database
      const user = await User.findById(decoded.id);
      
      if (!user) {
        return next(new Error('User not found'));
      }
      
      // Attach user to socket
      socket.user = {
        id: user._id.toString(),
        role: user.role,
        email: user.email,
        name: user.name
      };
      
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication failed'));
    }
  });
  
  // Handle connections
  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.user.email} (${socket.user.role})`);
    
    // Join role-based rooms
    if (socket.user.role === 'MENTOR') {
      socket.join('mentors');
      logger.info(`Mentor ${socket.user.email} joined mentors room`);
    }
    
    if (socket.user.role === 'ADMIN') {
      socket.join('admins');
      logger.info(`Admin ${socket.user.email} joined admins room`);
    }
    
    // Join user-specific room for private updates
    socket.join(`user:${socket.user.id}`);
    
    // Handle reconnect - send current queue state
    socket.on('sync_queue', async (callback) => {
      try {
        // Get current pending tickets for mentors
        if (socket.user.role === 'MENTOR' || socket.user.role === 'ADMIN') {
          const tickets = await ticketService.getTickets({
            user: socket.user,
            status: 'PENDING',
            limit: 100,
            skip: 0
          });
          
          if (callback && typeof callback === 'function') {
            callback({ success: true, tickets });
          }
        } else if (socket.user.role === 'STUDENT') {
          // Get student's tickets
          const tickets = await ticketService.getTickets({
            user: socket.user,
            limit: 100,
            skip: 0
          });
          
          if (callback && typeof callback === 'function') {
            callback({ success: true, tickets });
          }
        }
      } catch (error) {
        logger.error('Error syncing queue:', error);
        if (callback && typeof callback === 'function') {
          callback({ success: false, error: error.message });
        }
      }
    });
    
    // Register handlers based on role
    if (socket.user.role === 'MENTOR' || socket.user.role === 'ADMIN') {
      mentorHandlers(socket, io);
    }
    
    if (socket.user.role === 'ADMIN') {
      adminHandlers(socket, io);
    }
    
    // Handle disconnect
    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.user.email} - ${reason}`);
    });
    
    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error for ${socket.user.email}:`, error);
    });
  });
  
  return io;
};

module.exports = initializeSocketServer;


