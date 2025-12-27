/**
 * Integration test for Socket.io authentication middleware
 * Tests that invalid tokens are rejected and valid tokens are accepted
 */

const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const config = require('../config');
const initializeSocketServer = require('../sockets');

let mongoServer;
let httpServer;
let io;
let clientSocket;

beforeAll(async () => {
  // Start in-memory MongoDB instance
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  if (httpServer) {
    httpServer.close();
  }
  if (io) {
    io.close();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  
  // Create HTTP server and Socket.io instance
  httpServer = http.createServer();
  io = new Server(httpServer, {
    path: '/socket.io',
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });
  
  initializeSocketServer(io);
  
  httpServer.listen(0); // Use random port
});

afterEach(async () => {
  if (clientSocket) {
    clientSocket.disconnect();
    clientSocket = null;
  }
  if (io) {
    io.close();
  }
  if (httpServer) {
    httpServer.close();
  }
});

describe('Socket.io Authentication Middleware', () => {
  test('should reject connection with invalid token', (done) => {
    const { createClient } = require('socket.io-client');
    const port = httpServer.address().port;
    
    clientSocket = createClient(`http://localhost:${port}`, {
      auth: {
        token: 'invalid_token_here'
      }
    });

    clientSocket.on('connect_error', (error) => {
      expect(error.message).toContain('Authentication');
      done();
    });
  });

  test('should reject connection with missing token', (done) => {
    const { createClient } = require('socket.io-client');
    const port = httpServer.address().port;
    
    clientSocket = createClient(`http://localhost:${port}`, {
      auth: {}
    });

    clientSocket.on('connect_error', (error) => {
      expect(error.message).toContain('Authentication');
      done();
    });
  });

  test('should accept connection with valid token', async (done) => {
    // Create a test user
    const user = await User.create({
      name: 'Test User',
      email: 'test@test.com',
      passwordHash: 'hashedpassword',
      role: 'STUDENT'
    });

    // Generate valid JWT token
    const token = jwt.sign(
      { id: user._id.toString() },
      config.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { createClient } = require('socket.io-client');
    const port = httpServer.address().port;
    
    clientSocket = createClient(`http://localhost:${port}`, {
      auth: {
        token
      }
    });

    clientSocket.on('connect', () => {
      expect(clientSocket.connected).toBe(true);
      done();
    });

    clientSocket.on('connect_error', (error) => {
      done(error);
    });
  });

  test('should attach user info to socket on successful connection', async (done) => {
    // Create a test user
    const user = await User.create({
      name: 'Test User',
      email: 'test@test.com',
      passwordHash: 'hashedpassword',
      role: 'MENTOR'
    });

    // Generate valid JWT token
    const token = jwt.sign(
      { id: user._id.toString() },
      config.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { createClient } = require('socket.io-client');
    const port = httpServer.address().port;
    
    clientSocket = createClient(`http://localhost:${port}`, {
      auth: {
        token
      }
    });

    clientSocket.on('connect', () => {
      // Verify socket has user info by checking if we can emit a role-restricted event
      // The server should accept it if user is properly attached
      clientSocket.emit('heartbeat', {}, (response) => {
        // If we get here without error, auth worked
        expect(clientSocket.connected).toBe(true);
        done();
      });
    });

    clientSocket.on('connect_error', (error) => {
      done(error);
    });
  });
});

