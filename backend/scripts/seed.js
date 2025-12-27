/**
 * Database seeding script
 * Run with: node scripts/seed.js
 * Or: cd backend && npm run seed
 */

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const User = require('../src/models/User');
const Ticket = require('../src/models/Ticket');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/queue';

async function seed() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✓ Connected to MongoDB');

    // Clear existing data (optional - comment out to keep existing data)
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Ticket.deleteMany({});
    console.log('✓ Cleared existing data');

    // Create Admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@queue.com',
      passwordHash: 'admin123', // Will be hashed by pre-save hook
      role: 'ADMIN'
    });
    console.log(`✓ Created admin: ${admin.email} (password: admin123)`);

    // Create Mentors
    const mentor1 = await User.create({
      name: 'John Mentor',
      email: 'mentor1@queue.com',
      passwordHash: 'mentor123',
      role: 'MENTOR'
    });

    const mentor2 = await User.create({
      name: 'Jane Mentor',
      email: 'mentor2@queue.com',
      passwordHash: 'mentor123',
      role: 'MENTOR'
    });
    console.log(`✓ Created mentors: ${mentor1.email}, ${mentor2.email} (password: mentor123)`);

    // Create Students
    const student1 = await User.create({
      name: 'Alice Student',
      email: 'student1@queue.com',
      passwordHash: 'student123',
      role: 'STUDENT'
    });

    const student2 = await User.create({
      name: 'Bob Student',
      email: 'student2@queue.com',
      passwordHash: 'student123',
      role: 'STUDENT'
    });

    const student3 = await User.create({
      name: 'Charlie Student',
      email: 'student3@queue.com',
      passwordHash: 'student123',
      role: 'STUDENT'
    });
    console.log(`✓ Created students: ${student1.email}, ${student2.email}, ${student3.email} (password: student123)`);

    // Create Sample Tickets
    const tickets = await Ticket.create([
      {
        studentId: student1._id,
        title: 'Need help with React hooks',
        description: 'I am having trouble understanding useState and useEffect. Can someone help me?',
        priority: 'HIGH',
        status: 'PENDING'
      },
      {
        studentId: student1._id,
        title: 'MongoDB query optimization',
        description: 'How can I optimize my MongoDB queries for better performance?',
        priority: 'MEDIUM',
        status: 'PENDING'
      },
      {
        studentId: student2._id,
        title: 'Understanding async/await',
        description: 'I need help understanding how async/await works in JavaScript.',
        priority: 'HIGH',
        status: 'PENDING'
      },
      {
        studentId: student2._id,
        title: 'CSS Grid layout help',
        description: 'Can someone explain CSS Grid layout with examples?',
        priority: 'LOW',
        status: 'PENDING'
      },
      {
        studentId: student3._id,
        title: 'Node.js error handling',
        description: 'What are best practices for error handling in Node.js?',
        priority: 'MEDIUM',
        status: 'PENDING'
      }
    ]);

    console.log(`✓ Created ${tickets.length} sample tickets`);

    // Create one claimed ticket for demo
    const claimedTicket = await Ticket.create({
      studentId: student1._id,
      mentorId: mentor1._id,
      title: 'Already claimed ticket',
      description: 'This ticket was claimed by a mentor',
      priority: 'MEDIUM',
      status: 'CLAIMED',
      claimedAt: new Date()
    });
    console.log(`✓ Created 1 claimed ticket (claimed by ${mentor1.name})`);

    console.log('\n✅ Seeding completed successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('   Admin:  admin@queue.com / admin123');
    console.log('   Mentor: mentor1@queue.com / mentor123');
    console.log('   Student: student1@queue.com / student123');
    console.log('\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
}

seed();

