# Queue Server

Backend server for the real-time mentorship queue system.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and configure
3. Start MongoDB
4. Run `npm run dev` for development

## API Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/users/me` - Get current user profile
- `POST /api/tickets` - Create ticket (student)
- `GET /api/tickets` - List tickets
- `POST /api/tickets/:id/claim` - Claim ticket
- `POST /api/tickets/:id/resolve` - Resolve ticket
- `GET /api/admin/stats` - Get queue statistics (admin)

## Socket Events

See [Socket.io documentation](../docs/architecture.md) for event specifications.


