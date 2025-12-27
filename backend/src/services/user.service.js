const User = require('../models/User');
const logger = require('../utils/logger');

const getUserById = async (userId) => {
  const user = await User.findById(userId);
  
  if (!user) {
    const error = new Error('User not found');
    error.code = 'USER_NOT_FOUND';
    error.statusCode = 404;
    throw error;
  }
  
  return user;
};

module.exports = {
  getUserById
};


