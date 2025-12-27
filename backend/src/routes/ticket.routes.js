const express = require('express');
const { body } = require('express-validator');
const ticketController = require('../controllers/ticket.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../utils/validators');
const { ticketCreationLimiter } = require('../middlewares/rateLimiter.middleware');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create ticket (student only)
router.post(
  '/',
  ticketCreationLimiter, // Rate limiting
  [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ min: 3, max: 120 }).withMessage('Title must be between 3 and 120 characters'),
    body('description')
      .trim()
      .notEmpty().withMessage('Description is required')
      .isLength({ min: 10, max: 2000 }).withMessage('Description must be between 10 and 2000 characters'),
    body('priority')
      .optional()
      .isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority'),
    body('location')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Location must not exceed 100 characters')
  ],
  validate,
  ticketController.createTicket
);

// Get tickets (with filters)
router.get('/', ticketController.getTickets);

// Get single ticket
router.get('/:id', ticketController.getTicketById);

// Claim ticket (mentor only)
router.post('/:id/claim', ticketController.claimTicket);

// Resolve ticket (mentor/admin)
router.post(
  '/:id/resolve',
  [
    body('resolution').optional().trim()
  ],
  validate,
  ticketController.resolveTicket
);

// Cancel ticket (student/admin)
router.delete('/:id', ticketController.cancelTicket);

module.exports = router;


