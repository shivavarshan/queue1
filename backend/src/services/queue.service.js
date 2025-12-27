/**
 * Queue Service - Higher-level queue logic and Socket.io event emissions
 * This service handles real-time event broadcasting
 */

let ioInstance = null;

/**
 * Initialize the queue service with Socket.io instance
 */
const initialize = (io) => {
  ioInstance = io;
};

/**
 * Emit new_ticket event to mentors room
 */
const emitNewTicket = async (ticket) => {
  if (!ioInstance) {
    console.warn('Socket.io instance not initialized');
    return;
  }
  
  ioInstance.to('mentors').emit('new_ticket', {
    ticket: ticket.toObject ? ticket.toObject() : ticket
  });
};

/**
 * Emit ticket_claimed event to mentors and the student
 * Per spec: emit 'ticket_claimed' to mentors room and 'my_ticket_update' to student
 */
const emitTicketClaimed = async (ticket) => {
  if (!ioInstance) {
    console.warn('Socket.io instance not initialized');
    return;
  }
  
  const ticketData = {
    ticketId: ticket._id.toString(),
    mentorId: ticket.mentorId._id ? ticket.mentorId._id.toString() : ticket.mentorId.toString(),
    claimedAt: ticket.claimedAt,
    ticket: ticket.toObject ? ticket.toObject() : ticket
  };
  
  // Emit to all mentors (so they can remove from pending queue)
  ioInstance.to('mentors').emit('ticket_claimed', ticketData);
  
  // Emit to the specific student with 'my_ticket_update' event name
  const studentId = ticket.studentId._id ? ticket.studentId._id.toString() : ticket.studentId.toString();
  ioInstance.to(`user:${studentId}`).emit('my_ticket_update', ticketData);
};

/**
 * Emit ticket_resolved event
 */
const emitTicketResolved = async (ticket) => {
  if (!ioInstance) {
    console.warn('Socket.io instance not initialized');
    return;
  }
  
  const ticketData = {
    ticketId: ticket._id.toString(),
    resolvedAt: ticket.resolvedAt,
    ticket: ticket.toObject ? ticket.toObject() : ticket
  };
  
  // Broadcast to mentors, student, and admins
  ioInstance.to('mentors').emit('ticket_resolved', ticketData);
  ioInstance.to('admins').emit('ticket_resolved', ticketData);
  ioInstance.to(`user:${ticket.studentId._id ? ticket.studentId._id.toString() : ticket.studentId.toString()}`)
    .emit('ticket_resolved', ticketData);
};

/**
 * Emit queue_stats_update to admins
 */
const emitQueueStatsUpdate = (stats) => {
  if (!ioInstance) {
    console.warn('Socket.io instance not initialized');
    return;
  }
  
  ioInstance.to('admins').emit('queue_stats_update', stats);
};

module.exports = {
  initialize,
  emitNewTicket,
  emitTicketClaimed,
  emitTicketResolved,
  emitQueueStatsUpdate
};


