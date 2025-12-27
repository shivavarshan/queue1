const userService = require('../services/user.service');
const logger = require('../utils/logger');

const getMe = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.user.id);
    
    res.json({
      success: true,
      data: user.toPublicJSON()
    });
  } catch (error) {
    logger.error('Get me error:', error);
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);
    
    res.json({
      success: true,
      data: user.toPublicJSON()
    });
  } catch (error) {
    logger.error('Get user error:', error);
    next(error);
  }
};

module.exports = {
  getMe,
  getUserById
};


