const User = require('../models/User');
const jwt = require('jsonwebtoken');
const config = require('../config');
const logger = require('../utils/logger');

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN
  });
};

const register = async ({ name, email, password, role }) => {
  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    const error = new Error('User with this email already exists');
    error.code = 'EMAIL_EXISTS';
    error.statusCode = 409;
    throw error;
  }
  
  // Create new user (password will be hashed by pre-save hook)
  const user = new User({
    name,
    email,
    passwordHash: password, // Will be hashed in pre-save hook
    role: role || 'STUDENT'
  });
  
  await user.save();
  
  // Generate token
  const token = generateToken(user._id);
  
  return {
    user: user.toPublicJSON(),
    token
  };
};

const login = async (email, password) => {
  // Find user and include passwordHash
  const user = await User.findOne({ email }).select('+passwordHash');
  
  if (!user) {
    const error = new Error('Invalid email or password');
    error.code = 'INVALID_CREDENTIALS';
    error.statusCode = 401;
    throw error;
  }
  
  // Compare password
  const isMatch = await user.comparePassword(password);
  
  if (!isMatch) {
    const error = new Error('Invalid email or password');
    error.code = 'INVALID_CREDENTIALS';
    error.statusCode = 401;
    throw error;
  }
  
  // Update last seen
  user.lastSeenAt = new Date();
  await user.save();
  
  // Generate token
  const token = generateToken(user._id);
  
  return {
    user: user.toPublicJSON(),
    token
  };
};

module.exports = {
  register,
  login,
  generateToken
};


