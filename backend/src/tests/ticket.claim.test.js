/**
 * Unit test for atomic ticket claim - race condition simulation
 * Tests that only one mentor can claim a ticket when multiple claim simultaneously
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const ticketService = require('../services/ticket.service');

let mongoServer;

beforeAll(async () => {
  // Start in-memory MongoDB instance
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clear collections before each test
  await Ticket.deleteMany({});
  await User.deleteMany({});
});

describe('Atomic Ticket Claim - Race Condition Test', () => {
  test('should allow only one mentor to claim a ticket when multiple claim simultaneously', async () => {
    // Create a student user
    const student = await User.create({
      name: 'Test Student',
      email: 'student@test.com',
      passwordHash: 'hashedpassword',
      role: 'STUDENT'
    });

    // Create two mentor users
    const mentor1 = await User.create({
      name: 'Mentor 1',
      email: 'mentor1@test.com',
      passwordHash: 'hashedpassword',
      role: 'MENTOR'
    });

    const mentor2 = await User.create({
      name: 'Mentor 2',
      email: 'mentor2@test.com',
      passwordHash: 'hashedpassword',
      role: 'MENTOR'
    });

    // Create a pending ticket
    const ticket = await Ticket.create({
      studentId: student._id,
      title: 'Test Ticket',
      description: 'Test description',
      status: 'PENDING',
      priority: 'MEDIUM'
    });

    // Simulate two mentors trying to claim the same ticket simultaneously
    const claimPromises = [
      ticketService.claimTicket(ticket._id.toString(), mentor1._id.toString()),
      ticketService.claimTicket(ticket._id.toString(), mentor2._id.toString())
    ];

    const results = await Promise.allSettled(claimPromises);

    // Count successful claims (non-null results)
    const successfulClaims = results.filter(
      result => result.status === 'fulfilled' && result.value !== null
    );
    const failedClaims = results.filter(
      result => result.status === 'fulfilled' && result.value === null
    );

    // Assert: exactly one claim should succeed
    expect(successfulClaims.length).toBe(1);
    expect(failedClaims.length).toBe(1);

    // Verify the ticket was claimed by one of the mentors
    const updatedTicket = await Ticket.findById(ticket._id);
    expect(updatedTicket.status).toBe('CLAIMED');
    expect(updatedTicket.mentorId).toBeDefined();
    expect(updatedTicket.claimedAt).toBeDefined();

    // Verify the ticket can't be claimed again
    const thirdMentor = await User.create({
      name: 'Mentor 3',
      email: 'mentor3@test.com',
      passwordHash: 'hashedpassword',
      role: 'MENTOR'
    });

    const secondClaimAttempt = await ticketService.claimTicket(
      ticket._id.toString(),
      thirdMentor._id.toString()
    );
    expect(secondClaimAttempt).toBeNull();
  });

  test('should return null when claiming a non-existent ticket', async () => {
    const mentor = await User.create({
      name: 'Mentor',
      email: 'mentor@test.com',
      passwordHash: 'hashedpassword',
      role: 'MENTOR'
    });

    const fakeTicketId = new mongoose.Types.ObjectId();
    const result = await ticketService.claimTicket(
      fakeTicketId.toString(),
      mentor._id.toString()
    );

    expect(result).toBeNull();
  });

  test('should return null when claiming an already claimed ticket', async () => {
    const student = await User.create({
      name: 'Student',
      email: 'student@test.com',
      passwordHash: 'hashedpassword',
      role: 'STUDENT'
    });

    const mentor1 = await User.create({
      name: 'Mentor 1',
      email: 'mentor1@test.com',
      passwordHash: 'hashedpassword',
      role: 'MENTOR'
    });

    const mentor2 = await User.create({
      name: 'Mentor 2',
      email: 'mentor2@test.com',
      passwordHash: 'hashedpassword',
      role: 'MENTOR'
    });

    const ticket = await Ticket.create({
      studentId: student._id,
      title: 'Test Ticket',
      description: 'Test description',
      status: 'PENDING',
      priority: 'MEDIUM'
    });

    // First mentor claims successfully
    const firstClaim = await ticketService.claimTicket(
      ticket._id.toString(),
      mentor1._id.toString()
    );
    expect(firstClaim).not.toBeNull();
    expect(firstClaim.status).toBe('CLAIMED');

    // Second mentor tries to claim - should fail
    const secondClaim = await ticketService.claimTicket(
      ticket._id.toString(),
      mentor2._id.toString()
    );
    expect(secondClaim).toBeNull();
  });
});

