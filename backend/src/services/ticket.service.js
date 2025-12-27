const Ticket = require('../models/Ticket');
const logger = require('../utils/logger');

/**
 * Create a new ticket
 */
const createTicket = async ({ studentId, title, description, priority, location, meta }) => {
  const ticket = new Ticket({
    studentId,
    title,
    description,
    priority: priority || 'MEDIUM',
    location,
    meta: meta || {}
  });
  
  await ticket.save();
  
  // Populate student info
  await ticket.populate('studentId', 'name email avatarUrl');
  
  return ticket;
};

/**
 * Get tickets with filters based on user role
 * Supports query params: status, userId, claimedBy
 */
const getTickets = async ({ user, status, userId, claimedBy, limit, skip }) => {
  const query = {};
  
  // Support userId query param (for students to get their tickets)
  if (userId) {
    // Only allow if user is admin or the userId matches the requesting user
    if (user.role === 'ADMIN' || userId === user.id) {
      query.studentId = userId;
    } else {
      // Unauthorized - students can only see their own tickets
      const error = new Error('Unauthorized to view these tickets');
      error.code = 'UNAUTHORIZED';
      error.statusCode = 403;
      throw error;
    }
  }
  
  // Support claimedBy query param (for mentors to get their claimed tickets)
  if (claimedBy) {
    // Only allow if user is admin or the claimedBy matches the requesting user
    if (user.role === 'ADMIN' || claimedBy === user.id) {
      query.mentorId = claimedBy;
    } else {
      const error = new Error('Unauthorized to view these tickets');
      error.code = 'UNAUTHORIZED';
      error.statusCode = 403;
      throw error;
    }
  }
  
  // Role-based filtering (if no explicit userId/claimedBy)
  if (!userId && !claimedBy) {
    if (user.role === 'STUDENT') {
      query.studentId = user.id;
    } else if (user.role === 'MENTOR') {
      // Mentors can see pending tickets or their own claimed tickets
      if (status === 'CLAIMED' || status === 'IN_PROGRESS') {
        query.mentorId = user.id;
      } else if (!status || status === 'PENDING') {
        query.status = 'PENDING';
      }
    }
    // Admin can see all tickets (no query filter)
  }
  
  // Apply status filter if provided
  if (status && user.role !== 'STUDENT') {
    query.status = status;
  }
  
  const tickets = await Ticket.find(query)
    .populate('studentId', 'name email avatarUrl')
    .populate('mentorId', 'name email avatarUrl')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
  
  return tickets;
};

/**
 * Get single ticket by ID with authorization check
 */
const getTicketById = async (ticketId, user) => {
  const ticket = await Ticket.findById(ticketId)
    .populate('studentId', 'name email avatarUrl')
    .populate('mentorId', 'name email avatarUrl');
  
  if (!ticket) {
    const error = new Error('Ticket not found');
    error.code = 'TICKET_NOT_FOUND';
    error.statusCode = 404;
    throw error;
  }
  
  // Authorization check
  if (user.role === 'STUDENT' && ticket.studentId._id.toString() !== user.id) {
    const error = new Error('Unauthorized to view this ticket');
    error.code = 'UNAUTHORIZED';
    error.statusCode = 403;
    throw error;
  }
  
  if (user.role === 'MENTOR' && ticket.status !== 'PENDING' && 
      ticket.mentorId && ticket.mentorId._id.toString() !== user.id) {
    const error = new Error('Unauthorized to view this ticket');
    error.code = 'UNAUTHORIZED';
    error.statusCode = 403;
    throw error;
  }
  
  return ticket;
};

/**
 * ATOMIC CLAIM: Claim a ticket using atomic MongoDB operation
 * This prevents race conditions when multiple mentors try to claim the same ticket
 */
const claimTicket = async (ticketId, mentorId) => {
  // Atomic update: only claim if status is PENDING
  const claimed = await Ticket.findOneAndUpdate(
    { _id: ticketId, status: 'PENDING' },
    {
      $set: {
        status: 'CLAIMED',
        mentorId: mentorId,
        claimedAt: new Date()
      }
    },
    { new: true }
  )
    .populate('studentId', 'name email avatarUrl')
    .populate('mentorId', 'name email avatarUrl');
  
  // If claimed is null, ticket was already claimed by someone else
  if (!claimed) {
    logger.warn(`Ticket ${ticketId} claim failed - already claimed or not found`);
    return null;
  }
  
  logger.info(`Ticket ${ticketId} claimed by mentor ${mentorId}`);
  return claimed;
};

/**
 * Resolve a ticket
 */
const resolveTicket = async (ticketId, userId, resolution) => {
  const ticket = await Ticket.findById(ticketId);
  
  if (!ticket) {
    const error = new Error('Ticket not found');
    error.code = 'TICKET_NOT_FOUND';
    error.statusCode = 404;
    throw error;
  }
  
  // Authorization: only the claiming mentor or admin can resolve
  if (ticket.mentorId && ticket.mentorId.toString() !== userId) {
    // Check if user is admin
    const User = require('../models/User');
    const user = await User.findById(userId);
    if (user.role !== 'ADMIN') {
      const error = new Error('Only the claiming mentor or admin can resolve this ticket');
      error.code = 'UNAUTHORIZED';
      error.statusCode = 403;
      throw error;
    }
  }
  
  if (!ticket.canBeResolved()) {
    const error = new Error('Ticket cannot be resolved in its current state');
    error.code = 'INVALID_STATUS';
    error.statusCode = 400;
    throw error;
  }
  
  ticket.status = 'RESOLVED';
  ticket.resolvedAt = new Date();
  
  if (resolution) {
    ticket.meta = ticket.meta || {};
    ticket.meta.resolution = resolution;
  }
  
  await ticket.save();
  
  await ticket.populate('studentId', 'name email avatarUrl');
  await ticket.populate('mentorId', 'name email avatarUrl');
  
  return ticket;
};

/**
 * Cancel a ticket
 */
const cancelTicket = async (ticketId, userId) => {
  const ticket = await Ticket.findById(ticketId);
  
  if (!ticket) {
    const error = new Error('Ticket not found');
    error.code = 'TICKET_NOT_FOUND';
    error.statusCode = 404;
    throw error;
  }
  
  // Authorization: only student who created or admin can cancel
  if (ticket.studentId.toString() !== userId) {
    const User = require('../models/User');
    const user = await User.findById(userId);
    if (user.role !== 'ADMIN') {
      const error = new Error('Only the ticket creator or admin can cancel this ticket');
      error.code = 'UNAUTHORIZED';
      error.statusCode = 403;
      throw error;
    }
  }
  
  if (ticket.status === 'RESOLVED' || ticket.status === 'CANCELLED') {
    const error = new Error('Cannot cancel a resolved or already cancelled ticket');
    error.code = 'INVALID_STATUS';
    error.statusCode = 400;
    throw error;
  }
  
  ticket.status = 'CANCELLED';
  await ticket.save();
  
  await ticket.populate('studentId', 'name email avatarUrl');
  await ticket.populate('mentorId', 'name email avatarUrl');
  
  return ticket;
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  claimTicket,
  resolveTicket,
  cancelTicket
};


