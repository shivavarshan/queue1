const adminService = require('../../services/admin.service');
const queueService = require('../../services/queue.service');
const logger = require('../../utils/logger');

/**
 * Socket event handlers for admins
 */
const adminHandlers = (socket, io) => {
  /**
   * Handle request for immediate stats update
   */
  socket.on('request_stats', async () => {
    try {
      const stats = await adminService.getQueueStats();
      
      socket.emit('queue_stats_update', stats);
    } catch (error) {
      logger.error('Error fetching stats for admin:', error);
      socket.emit('error', {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch statistics'
      });
    }
  });
};

module.exports = adminHandlers;


