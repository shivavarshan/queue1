const adminService = require('../services/admin.service');
const logger = require('../utils/logger');

const getStats = async (req, res, next) => {
  try {
    const stats = await adminService.getQueueStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Get stats error:', error);
    next(error);
  }
};

module.exports = {
  getStats
};


