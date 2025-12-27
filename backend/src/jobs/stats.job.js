const adminService = require('../services/admin.service');
const queueService = require('../services/queue.service');
const logger = require('../utils/logger');

let intervalId = null;

/**
 * Start the stats job that runs every minute
 * Computes queue statistics and emits to admins
 */
const startStatsJob = () => {
  if (intervalId) {
    logger.warn('Stats job already running');
    return;
  }
  
  logger.info('Starting stats job (runs every 60 seconds)');
  
  // Run immediately on start
  runStatsUpdate();
  
  // Then run every 60 seconds
  intervalId = setInterval(async () => {
    await runStatsUpdate();
  }, 60000); // 60 seconds
};

/**
 * Stop the stats job
 */
const stopStatsJob = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    logger.info('Stats job stopped');
  }
};

/**
 * Run stats update and emit to admins
 */
const runStatsUpdate = async () => {
  try {
    const stats = await adminService.getQueueStats();
    
    // Emit to admins via socket
    queueService.emitQueueStatsUpdate(stats);
    
    logger.debug('Queue stats updated and emitted to admins');
  } catch (error) {
    logger.error('Error in stats job:', error);
  }
};

module.exports = {
  startStatsJob,
  stopStatsJob,
  runStatsUpdate
};


