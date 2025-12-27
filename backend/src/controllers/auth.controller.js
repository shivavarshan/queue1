const authService = require('../services/auth.service');
const logger = require('../utils/logger');

const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    
    const result = await authService.register({ name, email, password, role: role || 'STUDENT' });
    
    res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Registration error:', error);
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    const result = await authService.login(email, password);
    
    // Set JWT in HttpOnly cookie (more secure)
    res.cookie('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    
    res.json({
      success: true,
      data: {
        user: result.user,
        token: result.token // Also send in response for localStorage option
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    next(error);
  }
};

module.exports = {
  register,
  login
};


