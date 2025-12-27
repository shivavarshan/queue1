const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const authService = require('../services/auth.service');

describe('Auth Service', () => {
  describe('register', () => {
    it('should register a new user', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        role: 'STUDENT'
      };

      const result = await authService.register(userData);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(userData.email);
      expect(result.user.name).toBe(userData.name);
      expect(result.user.role).toBe('STUDENT');
    });

    it('should reject duplicate email', async () => {
      const userData = {
        name: 'Test User',
        email: 'duplicate@example.com',
        password: 'password123'
      };

      await authService.register(userData);

      await expect(authService.register(userData)).rejects.toThrow('EMAIL_EXISTS');
    });

    it('should hash password', async () => {
      const userData = {
        name: 'Test User',
        email: 'hashtest@example.com',
        password: 'password123'
      };

      await authService.register(userData);

      const user = await User.findOne({ email: userData.email }).select('+passwordHash');
      expect(user.passwordHash).not.toBe('password123');
      expect(user.passwordHash.length).toBeGreaterThan(20);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register({
        name: 'Test User',
        email: 'login@example.com',
        password: 'password123',
        role: 'STUDENT'
      });
    });

    it('should login with valid credentials', async () => {
      const result = await authService.login('login@example.com', 'password123');

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe('login@example.com');
    });

    it('should reject invalid email', async () => {
      await expect(authService.login('wrong@example.com', 'password123'))
        .rejects.toThrow('INVALID_CREDENTIALS');
    });

    it('should reject invalid password', async () => {
      await expect(authService.login('login@example.com', 'wrongpassword'))
        .rejects.toThrow('INVALID_CREDENTIALS');
    });
  });
});

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'New User',
          email: 'newuser@example.com',
          password: 'password123',
          role: 'STUDENT'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('token');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid@example.com'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await authService.register({
        name: 'Test User',
        email: 'apilogin@example.com',
        password: 'password123'
      });
    });

    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'apilogin@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('token');
    });

    it('should reject invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'apilogin@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});
