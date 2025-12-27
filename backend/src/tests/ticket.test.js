const Ticket = require('../models/Ticket');
const User = require('../models/User');
const ticketService = require('../services/ticket.service');
const authService = require('../services/auth.service');

describe('Ticket Service', () => {
  let student, mentor1, mentor2;

  beforeEach(async () => {
    // Create test users
    const studentResult = await authService.register({
      name: 'Test Student',
      email: 'student@test.com',
      password: 'password123',
      role: 'STUDENT'
    });
    student = await User.findById(studentResult.user._id);

    const mentor1Result = await authService.register({
      name: 'Mentor 1',
      email: 'mentor1@test.com',
      password: 'password123',
      role: 'MENTOR'
    });
    mentor1 = await User.findById(mentor1Result.user._id);

    const mentor2Result = await authService.register({
      name: 'Mentor 2',
      email: 'mentor2@test.com',
      password: 'password123',
      role: 'MENTOR'
    });
    mentor2 = await User.findById(mentor2Result.user._id);
  });

  describe('createTicket', () => {
    it('should create a new ticket', async () => {
      const ticket = await ticketService.createTicket({
        studentId: student._id,
        title: 'Test Ticket',
        description: 'Test Description',
        priority: 'HIGH'
      });

      expect(ticket).toBeDefined();
      expect(ticket.status).toBe('PENDING');
      expect(ticket.title).toBe('Test Ticket');
      expect(ticket.studentId.toString()).toBe(student._id.toString());
    });
  });

  describe('claimTicket - ATOMIC OPERATION', () => {
    let ticket;

    beforeEach(async () => {
      ticket = await ticketService.createTicket({
        studentId: student._id,
        title: 'Test Ticket',
        description: 'Test Description'
      });
    });

    it('should atomically claim a pending ticket', async () => {
      const claimed = await ticketService.claimTicket(ticket._id, mentor1._id);

      expect(claimed).not.toBeNull();
      expect(claimed.status).toBe('CLAIMED');
      expect(claimed.mentorId.toString()).toBe(mentor1._id.toString());
      expect(claimed.claimedAt).toBeDefined();
    });

    it('should return null if ticket is already claimed', async () => {
      // First mentor claims
      const firstClaim = await ticketService.claimTicket(ticket._id, mentor1._id);
      expect(firstClaim).not.toBeNull();

      // Second mentor tries to claim - should return null
      const secondClaim = await ticketService.claimTicket(ticket._id, mentor2._id);
      expect(secondClaim).toBeNull();

      // Verify ticket is still claimed by first mentor
      const updatedTicket = await Ticket.findById(ticket._id);
      expect(updatedTicket.status).toBe('CLAIMED');
      expect(updatedTicket.mentorId.toString()).toBe(mentor1._id.toString());
    });

    it('should prevent concurrent claims (race condition test)', async () => {
      // Simulate two mentors trying to claim simultaneously
      const claimPromises = [
        ticketService.claimTicket(ticket._id, mentor1._id),
        ticketService.claimTicket(ticket._id, mentor2._id)
      ];

      const results = await Promise.all(claimPromises);

      // Only one should succeed
      const successfulClaims = results.filter(r => r !== null);
      expect(successfulClaims.length).toBe(1);

      // Verify final state
      const finalTicket = await Ticket.findById(ticket._id);
      expect(finalTicket.status).toBe('CLAIMED');
      expect([mentor1._id.toString(), mentor2._id.toString()]).toContain(
        finalTicket.mentorId.toString()
      );
    });

    it('should return null if ticket status is not PENDING', async () => {
      // Claim the ticket first
      await ticketService.claimTicket(ticket._id, mentor1._id);

      // Try to claim again - should return null
      const result = await ticketService.claimTicket(ticket._id, mentor2._id);
      expect(result).toBeNull();
    });
  });

  describe('resolveTicket', () => {
    let ticket;

    beforeEach(async () => {
      ticket = await ticketService.createTicket({
        studentId: student._id,
        title: 'Test Ticket',
        description: 'Test Description'
      });
      await ticketService.claimTicket(ticket._id, mentor1._id);
    });

    it('should resolve a claimed ticket', async () => {
      const resolved = await ticketService.resolveTicket(ticket._id, mentor1._id);

      expect(resolved.status).toBe('RESOLVED');
      expect(resolved.resolvedAt).toBeDefined();
    });

    it('should reject resolving unclaimed ticket', async () => {
      const newTicket = await ticketService.createTicket({
        studentId: student._id,
        title: 'New Ticket',
        description: 'New Description'
      });

      await expect(
        ticketService.resolveTicket(newTicket._id, mentor1._id)
      ).rejects.toThrow();
    });
  });

  describe('getTickets', () => {
    beforeEach(async () => {
      // Create multiple tickets
      await ticketService.createTicket({
        studentId: student._id,
        title: 'Ticket 1',
        description: 'Description 1'
      });
      await ticketService.createTicket({
        studentId: student._id,
        title: 'Ticket 2',
        description: 'Description 2'
      });
    });

    it('should return tickets for student', async () => {
      const tickets = await ticketService.getTickets({
        user: { id: student._id.toString(), role: 'STUDENT' }
      });

      expect(tickets.length).toBe(2);
      tickets.forEach(ticket => {
        expect(ticket.studentId._id.toString()).toBe(student._id.toString());
      });
    });

    it('should return pending tickets for mentor', async () => {
      const tickets = await ticketService.getTickets({
        user: { id: mentor1._id.toString(), role: 'MENTOR' },
        status: 'PENDING'
      });

      expect(tickets.length).toBeGreaterThan(0);
      tickets.forEach(ticket => {
        expect(ticket.status).toBe('PENDING');
      });
    });
  });
});
