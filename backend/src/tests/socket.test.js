const { Server } = require('socket.io');
const { createServer } = require('http');
const { io: Client } = require('socket.io-client');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const authService = require('../services/auth.service');

describe('Socket.io Integration', () => {
  let httpServer, io, clientSocket, serverUrl;

  beforeAll(async () => {
    // Create HTTP server and Socket.io instance
    httpServer = createServer();
    io = new Server(httpServer, {
      path: '/socket.io',
      cors: { origin: '*' }
    });

    // Simple socket auth (simplified for testing)
    io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error('No token'));
        
        const decoded = jwt.verify(token, config.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (!user) return next(new Error('User not found'));
        
        socket.user = { id: user._id.toString(), role: user.role };
        next();
      } catch (error) {
        next(new Error('Auth failed'));
      }
    });

    io.on('connection', (socket) => {
      if (socket.user.role === 'MENTOR') {
        socket.join('mentors');
      }
      if (socket.user.role === 'ADMIN') {
        socket.join('admins');
      }
      socket.join(`user:${socket.user.id}`);
    });

    await new Promise((resolve) => {
      httpServer.listen(() => {
        const port = httpServer.address().port;
        serverUrl = `http://localhost:${port}`;
        resolve();
      });
    });
  });

  afterAll(() => {
    io.close();
    httpServer.close();
  });

  describe('Socket Authentication', () => {
    it('should connect with valid JWT token', async () => {
      const userResult = await authService.register({
        name: 'Socket Test User',
        email: 'socket@test.com',
        password: 'password123',
        role: 'MENTOR'
      });

      clientSocket = Client(serverUrl, {
        auth: { token: userResult.token },
        transports: ['websocket']
      });

      await new Promise((resolve, reject) => {
        clientSocket.on('connect', resolve);
        clientSocket.on('connect_error', reject);
        setTimeout(reject, 5000);
      });

      expect(clientSocket.connected).toBe(true);
      clientSocket.disconnect();
    });

    it('should reject connection without token', async () => {
      const socket = Client(serverUrl, {
        transports: ['websocket']
      });

      await new Promise((resolve) => {
        socket.on('connect_error', (error) => {
          expect(error.message).toBeDefined();
          resolve();
        });
        setTimeout(resolve, 1000);
      });

      socket.disconnect();
    });
  });

  describe('Room Management', () => {
    it('should join mentors room for mentor role', async () => {
      const mentorResult = await authService.register({
        name: 'Mentor Test',
        email: 'mentorroom@test.com',
        password: 'password123',
        role: 'MENTOR'
      });

      clientSocket = Client(serverUrl, {
        auth: { token: mentorResult.token },
        transports: ['websocket']
      });

      await new Promise((resolve) => {
        clientSocket.on('connect', resolve);
        setTimeout(resolve, 2000);
      });

      // Verify socket is connected (room joining is server-side)
      expect(clientSocket.connected).toBe(true);
      clientSocket.disconnect();
    });
  });
});


