const ticketService = require('../services/ticket.service');
const queueService = require('../services/queue.service');
const logger = require('../utils/logger');

const createTicket = async (req, res, next) => {
  try {
    const { title, description, priority, location, meta } = req.body;
    const studentId = req.user.id;
    
    const ticket = await ticketService.createTicket({
      studentId,
      title,
      description,
      priority: priority || 'MEDIUM',
      location,
      meta
    });
    
    // Emit new_ticket event to mentors via queue service
    await queueService.emitNewTicket(ticket);
    
    res.status(201).json({
      success: true,
      data: ticket
    });
  } catch (error) {
    logger.error('Create ticket error:', error);
    next(error);
  }
};

const getTickets = async (req, res, next) => {
  try {
    const { status, userId, claimedBy, limit = 50, skip = 0 } = req.query;
    const user = req.user;
    
    const tickets = await ticketService.getTickets({
      user,
      status,
      userId,
      claimedBy,
      limit: parseInt(limit),
      skip: parseInt(skip)
    });
    
    res.json({
      success: true,
      data: tickets
    });
  } catch (error) {
    logger.error('Get tickets error:', error);
    next(error);
  }
};

const getTicketById = async (req, res, next) => {
  try {
    const ticket = await ticketService.getTicketById(req.params.id, req.user);
    
    res.json({
      success: true,
      data: ticket
    });
  } catch (error) {
    logger.error('Get ticket error:', error);
    next(error);
  }
};

const claimTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const mentorId = req.user.id;
    
    if (req.user.role !== 'MENTOR' && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Only mentors can claim tickets'
        }
      });
    }
    
    const ticket = await ticketService.claimTicket(id, mentorId);
    
    if (!ticket) {
      return res.status(409).json({
        error: 'Ticket already claimed'
      });
    }
    
    // Emit ticket_claimed event
    await queueService.emitTicketClaimed(ticket);
    
    res.json({
      success: true,
      data: ticket
    });
  } catch (error) {
    logger.error('Claim ticket error:', error);
    next(error);
  }
};

const resolveTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { resolution } = req.body;
    const userId = req.user.id;
    
    const ticket = await ticketService.resolveTicket(id, userId, resolution);
    
    // Emit ticket_resolved event
    await queueService.emitTicketResolved(ticket);
    
    res.json({
      success: true,
      data: ticket
    });
  } catch (error) {
    logger.error('Resolve ticket error:', error);
    next(error);
  }
};

const cancelTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const ticket = await ticketService.cancelTicket(id, userId);
    
    res.json({
      success: true,
      data: ticket
    });
  } catch (error) {
    logger.error('Cancel ticket error:', error);
    next(error);
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  claimTicket,
  resolveTicket,
  cancelTicket
};


