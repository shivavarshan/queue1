# QUEUE - Real-time MERN Mentorship System

A production-ready real-time mentorship queue system built with MongoDB, Express, React, and Node.js (MERN stack) with Socket.io for real-time updates.

## Features

- **Real-time Ticket Management**: Students submit tickets, mentors claim and resolve them in real-time
- **Atomic Claim Logic**: Prevents race conditions when multiple mentors try to claim the same ticket
- **Role-based Access**: Student, Mentor, and Admin roles with appropriate permissions
- **Live Statistics**: Admin dashboard with real-time queue metrics and mentor leaderboards
- **WebSocket Integration**: Socket.io for instant updates across all clients

## Tech Stack

- **Backend**: Node.js 18+, Express, Socket.io, MongoDB (Mongoose)
- **Frontend**: React, Vite, Socket.io-client, Axios
- **Authentication**: JWT (JSON Web Tokens)
- **Testing**: Jest, Supertest, Vitest

## Project Structure

```
QUEUE/
├── backend/          # Node.js backend (Express + Socket.io)
│   ├── src/
│   │   ├── models/      # Mongoose models
│   │   ├── controllers/ # Request handlers
│   │   ├── routes/       # API routes
│   │   ├── services/    # Business logic
│   │   ├── sockets/      # Socket.io handlers
│   │   ├── middlewares/ # Auth, error handling
│   │   └── utils/       # Helpers, logger
│   ├── scripts/         # Database seeding
│   └── package.json
│
└── frontend/         # React frontend (Vite)
    ├── src/
    │   ├── components/  # React components
    │   ├── pages/       # Page components
    │   ├── services/    # API & Socket services
    │   ├── contexts/    # React Context
    │   └── hooks/       # Custom hooks
    └── package.json
```

## Prerequisites

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **MongoDB** - Either:
  - Local MongoDB installation ([Download here](https://www.mongodb.com/try/download/community))
  - OR MongoDB Atlas (cloud) - [Sign up here](https://www.mongodb.com/cloud/atlas)

## Quick Start

### 1. Install Node.js

If you don't have Node.js installed:
1. Download Node.js LTS from https://nodejs.org/
2. Install it (check "Add to PATH" during installation)
3. Restart your terminal/PowerShell
4. Verify: `node --version` and `npm --version`

### 2. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Set Up Environment Variables

**Backend (`backend/.env`):**

Create `backend/.env` file:

```env
PORT=4000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/queue
JWT_SECRET=your_jwt_secret_change_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**For MongoDB Atlas**, use:
```env
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/queue?retryWrites=true&w=majority
```

**Frontend (`frontend/.env`):**

Create `frontend/.env` file:

```env
VITE_API_URL=http://localhost:4000/api
VITE_SOCKET_URL=http://localhost:4000
```

### 4. Start MongoDB

**Option A: Local MongoDB**

```bash
# Start MongoDB service (Windows)
# MongoDB should start automatically if installed as a service

# Or start manually:
mongod --dbpath "C:\data\db"
```

**Option B: MongoDB Atlas (Cloud)**

1. Sign up at https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Get connection string
4. Update `MONGO_URI` in `backend/.env`

### 5. Seed Database (Optional)

```bash
# From project root
cd backend
node scripts/seed.js
```

This creates sample users:
- **Admin**: `admin@queue.com` / `admin123`
- **Mentor**: `mentor1@queue.com` / `mentor123`
- **Student**: `student1@queue.com` / `student123`

### 6. Start Development Servers

**Terminal 1 - Backend:**

```bash
cd backend
npm run dev
```

You should see:
```
Server running on port 4000
MongoDB connected successfully
Socket.io path: /socket.io
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

You should see:
```
VITE ready in XXX ms
➜  Local:   http://localhost:5173/
```

### 7. Access the Application

1. Open browser: `http://localhost:5173`
2. Register a new user or login with seeded credentials
3. Test the real-time features!

## Testing

### Backend Tests

```bash
cd backend
npm test
```

**Test Files:**
- `src/tests/ticket.claim.test.js` - Atomic claim race condition test
- `src/tests/socket.auth.test.js` - Socket.io authentication middleware test
- `src/tests/auth.test.js` - Authentication API tests
- `src/tests/ticket.test.js` - Ticket API tests

**Run specific test:**
```bash
npm test -- ticket.claim.test.js
npm test -- socket.auth.test.js
```

### Frontend Tests

```bash
cd frontend
npm test
```

### Demo & Acceptance Testing

#### Prerequisites
1. Start MongoDB (local or Atlas)
2. Set environment variables:
   ```env
   MONGO_URI=mongodb://localhost:27017/queue
   JWT_SECRET=your_jwt_secret_here
   PORT=4000
   ```
3. Start backend: `cd backend && npm run dev`
4. Start frontend: `cd frontend && npm run dev`

#### Test 1: Atomic Claim Race Condition

**Goal**: Verify only one mentor can claim a ticket when multiple try simultaneously.

**Steps**:
1. Open two browser windows/tabs as different mentors
2. Both mentors should see the same pending ticket
3. Both mentors click "Claim" on the same ticket at the same time
4. **Expected**: 
   - One mentor gets success (200) and ticket moves to "My Queue"
   - Other mentor gets 409 error with toast: "Ticket already claimed by another mentor"
   - Ticket status changes to "CLAIMED" in database

**Verify in database**:
```bash
# Connect to MongoDB
mongosh mongodb://localhost:27017/queue

# Check ticket status
db.tickets.findOne({ status: "CLAIMED" })
```

#### Test 2: Real-time Ticket Flow

**Goal**: Verify real-time updates work correctly.

**Steps**:
1. Open student window and create a ticket
2. Open mentor window - should see new ticket appear in "Pending" column
3. Mentor claims ticket
4. **Expected**:
   - Student receives `my_ticket_update` event and sees ticket status change to "CLAIMED"
   - Mentor sees ticket move from "Pending" to "My Queue"
   - All other mentors see ticket removed from "Pending"
5. Mentor resolves ticket
6. **Expected**:
   - Student receives `ticket_resolved` event
   - Admin dashboard stats update within 1 minute

#### Test 3: Socket Reconnect & State Sync

**Goal**: Verify queue state syncs correctly after reconnect.

**Steps**:
1. Open mentor window and note pending tickets
2. Disconnect network (or stop/restart backend)
3. Reconnect network (or restart backend)
4. **Expected**:
   - Socket reconnects automatically
   - Client fetches fresh snapshot: `GET /tickets?status=pending`
   - UI matches server state (no missed tickets)

**Verify in browser console**:
- Check for "Socket reconnected" message
- Check Network tab for `GET /tickets?status=pending` request

#### Test 4: Socket Authentication

**Goal**: Verify invalid tokens are rejected.

**Steps**:
1. Open browser DevTools → Console
2. Manually connect with invalid token:
   ```javascript
   const socket = io('http://localhost:4000', {
     auth: { token: 'invalid_token' }
   });
   socket.on('connect_error', (err) => console.log('Auth failed:', err));
   ```
3. **Expected**: Connection rejected with authentication error

#### Test 5: Admin Stats Aggregation

**Goal**: Verify admin stats update every minute.

**Steps**:
1. Login as admin
2. Create and resolve some tickets
3. Wait 1 minute
4. **Expected**:
   - Admin dashboard receives `queue_stats_update` event
   - Stats include: pendingCount, claimedCount, resolvedCount, avgWaitTime, avgResolveTime, leaderboard
5. Also test REST endpoint: `GET /api/admin/stats`
6. **Expected**: Returns same stats object

**Verify via API**:
```bash
# Get admin token first (from login response)
curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" http://localhost:4000/api/admin/stats
```

#### Test 6: Permission Checks

**Goal**: Verify role-based access control.

**Steps**:
1. Login as student
2. Try to claim a ticket: `POST /api/tickets/:id/claim`
3. **Expected**: 403 Forbidden - "Only mentors can claim tickets"
4. Try to view another student's ticket: `GET /api/tickets/:otherStudentTicketId`
5. **Expected**: 403 Forbidden - "Unauthorized to view this ticket"

### Unit Test: Atomic Claim Race Condition

**Run the test**:
```bash
cd backend
npm test -- ticket.claim.test.js
```

**What it tests**:
- Creates one pending ticket
- Simulates two mentors claiming simultaneously using `Promise.all`
- Verifies exactly one succeeds (non-null) and one fails (null)
- Verifies ticket status is "CLAIMED" after
- Verifies ticket cannot be claimed again

### Integration Test: Socket Authentication

**Run the test**:
```bash
cd backend
npm test -- socket.auth.test.js
```

**What it tests**:
- Invalid token is rejected
- Missing token is rejected
- Valid token is accepted
- User info is attached to socket

### Sample Environment Variables

Create `.env` in project root:

```env
# Backend
PORT=4000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/queue
JWT_SECRET=super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173

# Frontend (frontend/.env)
VITE_API_BASE_URL=http://localhost:4000/api
VITE_SOCKET_URL=http://localhost:4000
```

### Suggested Commit Messages

```
fix: atomic ticket claim with findOneAndUpdate
feat: socket.io JWT auth middleware with role-based authorization
feat: client-side reconnect handling with queue state sync
feat: admin stats aggregation job (runs every minute)
test: atomic claim race condition unit test
test: socket.io authentication integration test
feat: improved validation (title 3-120 chars, description < 2000)
feat: rate limiting for ticket creation and auth endpoints
fix: emit my_ticket_update to student on ticket claim
feat: add database indexes for performance
```

## API Documentation

See [docs/api-specs.md](./docs/api-specs.md) for detailed API documentation.

## Architecture

See [docs/architecture.md](./docs/architecture.md) for complete architecture details.

## Troubleshooting

### "npm is not recognized"
- **Solution**: Install Node.js from https://nodejs.org/ and restart terminal

### "MongoDB connection error"
- **Solution**: 
  - Make sure MongoDB is running locally, OR
  - Check `MONGO_URI` in `backend/.env` for Atlas connection string

### "Port already in use"
- **Solution**: Change `PORT` in `backend/.env` or kill the process using the port

### "Cannot find module"
- **Solution**: Run `npm install` in the respective directory (`backend` or `frontend`)

### Socket.io connection failed
- **Solution**: 
  - Check `VITE_SOCKET_URL` in `frontend/.env`
  - Make sure backend is running
  - Check CORS settings in `backend/src/app.js`

## Project Commands

```bash
# Backend
cd backend
npm install          # Install dependencies
npm run dev          # Start development server
npm test             # Run tests
npm run lint         # Lint code
npm run seed         # Seed database

# Frontend
cd frontend
npm install          # Install dependencies
npm run dev          # Start development server
npm test             # Run tests
npm run build        # Build for production
npm run lint         # Lint code
```

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `4000` |
| `NODE_ENV` | Environment | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/queue` |
| `JWT_SECRET` | JWT signing secret | (required) |
| `JWT_EXPIRES_IN` | Token expiry | `7d` |
| `CLIENT_URL` | Frontend URL | `http://localhost:5173` |

### Frontend (`frontend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:4000/api` |
| `VITE_SOCKET_URL` | Socket.io server URL | `http://localhost:4000` |

## License

MIT
