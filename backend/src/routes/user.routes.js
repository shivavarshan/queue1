const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

// Get current user profile
router.get('/me', authenticate, userController.getMe);

// Get user by ID
router.get('/:id', authenticate, userController.getUserById);

module.exports = router;


