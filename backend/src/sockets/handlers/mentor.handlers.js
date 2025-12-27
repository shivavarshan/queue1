const ticketService = require('../../services/ticket.service');
const queueService = require('../../services/queue.service');
const logger = require('../../utils/logger');

/**
 * Socket event handlers for mentors
 */
const mentorHandlers = (socket, io) => {
  /**
   * Handle claim_ticket event with acknowledge callback
   * Uses atomic claim logic to prevent race conditions
   * Authorization: Only mentors can claim tickets
   */
  socket.on('claim_ticket', async ({ ticketId }, acknowledge) => {
    try {
      // Role-based authorization: only mentors can claim
      if (socket.user.role !== 'MENTOR' && socket.user.role !== 'ADMIN') {
        const errorResponse = {
          success: false,
          code: 'FORBIDDEN',
          message: 'Only mentors can claim tickets'
        };
        if (acknowledge && typeof acknowledge === 'function') {
          acknowledge(errorResponse);
        } else {
          socket.emit('error', errorResponse);
        }
        return;
      }
      
      const mentorId = socket.user.id;
      
      logger.info(`Mentor ${socket.user.email} attempting to claim ticket ${ticketId}`);
      
      // Atomic claim operation
      const ticket = await ticketService.claimTicket(ticketId, mentorId);
      
      if (!ticket) {
        // Ticket was already claimed by someone else
        const errorResponse = {
          success: false,
          code: 'ALREADY_CLAIMED',
          message: 'Ticket has already been claimed by another mentor',
          ticketId
        };
        
        if (acknowledge && typeof acknowledge === 'function') {
          acknowledge(errorResponse);
        } else {
          socket.emit('error', errorResponse);
        }
        return;
      }
      
      // Emit ticket_claimed event to all relevant clients
      await queueService.emitTicketClaimed(ticket);
      
      // Success response
      const successResponse = {
        success: true,
        ticketId: ticket._id.toString(),
        ticket: ticket.toObject ? ticket.toObject() : ticket
      };
      
      // Send acknowledge callback if provided
      if (acknowledge && typeof acknowledge === 'function') {
        acknowledge(successResponse);
      } else {
        socket.emit('ticket_claimed_success', successResponse);
      }
      
      logger.info(`Ticket ${ticketId} successfully claimed by mentor ${socket.user.email}`);
    } catch (error) {
      logger.error('Error claiming ticket via socket:', error);
      const errorResponse = {
        success: false,
        code: 'SERVER_ERROR',
        message: error.message || 'Failed to claim ticket'
      };
      
      if (acknowledge && typeof acknowledge === 'function') {
        acknowledge(errorResponse);
      } else {
        socket.emit('error', errorResponse);
      }
    }
  });
  
  /**
   * Handle resolve_ticket event with acknowledge callback
   * Authorization: Only the mentor who claimed it or admin can resolve
   */
  socket.on('resolve_ticket', async ({ ticketId, resolution }, acknowledge) => {
    try {
      const userId = socket.user.id;
      
      logger.info(`User ${socket.user.email} resolving ticket ${ticketId}`);
      
      // Authorization check is done in ticketService.resolveTicket
      // It ensures only the claiming mentor or admin can resolve
      const ticket = await ticketService.resolveTicket(ticketId, userId, resolution);
      
      // Emit ticket_resolved event
      await queueService.emitTicketResolved(ticket);
      
      // Success response
      const successResponse = {
        success: true,
        ticketId: ticket._id.toString(),
        ticket: ticket.toObject ? ticket.toObject() : ticket
      };
      
      // Send acknowledge callback if provided
      if (acknowledge && typeof acknowledge === 'function') {
        acknowledge(successResponse);
      } else {
        socket.emit('ticket_resolved_success', successResponse);
      }
      
      logger.info(`Ticket ${ticketId} resolved by ${socket.user.email}`);
    } catch (error) {
      logger.error('Error resolving ticket via socket:', error);
      const errorResponse = {
        success: false,
        code: 'SERVER_ERROR',
        message: error.message || 'Failed to resolve ticket'
      };
      
      if (acknowledge && typeof acknowledge === 'function') {
        acknowledge(errorResponse);
      } else {
        socket.emit('error', errorResponse);
      }
    }
  });
  
  /**
   * Handle heartbeat (optional - for presence tracking)
   */
  socket.on('heartbeat', async () => {
    try {
      // Update last seen in database
      const User = require('../../models/User');
      await User.findByIdAndUpdate(socket.user.id, {
        lastSeenAt: new Date()
      });
    } catch (error) {
      logger.error('Error updating heartbeat:', error);
    }
  });
};

module.exports = mentorHandlers;


