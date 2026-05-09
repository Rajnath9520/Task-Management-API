# Task Management REST API

A robust, production-ready Task Management API built with **Node.js**, **Express.js**, and **MongoDB**. Features JWT authentication, filtering, pagination, Swagger docs, and Docker support.

---

## Features

| Feature | Details |
|---|---|
| CRUD | Create, Read, Update, Delete tasks |
| Filtering | By `status`, `priority`, full-text `search` |
| Pagination | `page`, `limit`, `sortBy`, `sortOrder` |
| Auth | JWT Bearer token (register / login) |
| Validation | Joi schema validation on all inputs |
| Error handling | Centralised, normalised error responses |
| Rate limiting | Per-IP with `express-rate-limit` |
| Security | `helmet` headers, scoped data per user |
| Stats endpoint | Aggregated task counts by status & priority |
| Bulk delete | Delete all tasks of a given status |
| Swagger UI | Auto-generated interactive docs |
| Unit tests | Jest |
| Docker | Dockerfile + docker-compose (with Mongo Express) |

---

## Project Structure

```
src/
├── app.js                        # Entry point
├── config/
│   ├── database.js               # Mongoose connection
│   └── swagger.js                # Swagger config
├── controllers/
│   ├── auth.controller.js        # Register, login, me
│   └── task.controller.js        # Full task CRUD + extras
├── middlewares/
│   ├── auth.middleware.js        # JWT protect + signToken
│   ├── error.middleware.js       # Global error handler
│   ├── rateLimiter.middleware.js # Rate limiting
│   └── validate.middleware.js    # Joi validation factory
├── models/
│   ├── task.model.js             # Task schema + indexes
│   └── user.model.js             # User schema + bcrypt
├── routes/
│   ├── auth.routes.js            # /api/v1/auth
│   └── task.routes.js            # /api/v1/tasks
├── utils/
│   └── helpers.js                # AppError, asyncHandler, sendSuccess, pagination
└── validators/
    └── schemas.js                # Joi schemas
tests/
└── helpers.test.js               # Unit tests
```

---

## Quick Start

### 1. Local Development

```bash
# Clone and install
npm install

# Configure environment
cp .env.example .env
# Edit .env — set MONGODB_URI and JWT_SECRET

# Start dev server (nodemon)
npm run dev
```

### 2. Docker (Recommended)

```bash
# Start everything
docker-compose up -d

# Stop
docker-compose down
```

- API: http://localhost:3000
- Swagger: http://localhost:3000/api-docs
- Mongo Express: http://localhost:8081 (admin/admin)

---

## API Reference

### Base URL
```
http://localhost:3000/api/v1
```

### Auth Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login and get JWT |
| GET | `/auth/me` | Get current user (X) |

### Task Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/tasks` | Create a task (X) |
| GET | `/tasks` | Get all tasks with filters (X) |
| GET | `/tasks/stats` | Get task statistics (X) |
| GET | `/tasks/:id` | Get a single task (X) |
| PUT | `/tasks/:id` | Full update a task (X) |
| PATCH | `/tasks/:id/status` | Update only status (X) |
| DELETE | `/tasks/:id` | Delete a task (X) |
| DELETE | `/tasks?status=pending` | Bulk delete by status (X) |

X = Requires `Authorization: Bearer <token>` header

### Query Parameters for GET /tasks

| Param | Type | Example | Description |
|---|---|---|---|
| `status` | string | `pending` | Filter by status |
| `priority` | string | `high` | Filter by priority |
| `search` | string | `meeting` | Search in title & description |
| `page` | integer | `1` | Page number (default: 1) |
| `limit` | integer | `10` | Items per page (default: 10, max: 100) |
| `sortBy` | string | `createdAt` | Sort field |
| `sortOrder` | string | `desc` | `asc` or `desc` |

### Task Schema

```json
{
  "id": "664a1b2c3d4e5f6a7b8c9d0e",
  "title": "Finish API documentation",
  "description": "Write Swagger and README",
  "status": "pending | in-progress | completed",
  "priority": "low | medium | high",
  "createdAt": "2024-05-19T10:00:00.000Z",
  "updatedAt": "2024-05-19T12:00:00.000Z"
}
```

### Response Format

**Success:**
```json
{
  "success": true,
  "data": { ... },
  "pagination": { "total": 50, "page": 1, "limit": 10, "totalPages": 5, "hasNextPage": true, "hasPrevPage": false }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["Title must be at least 3 characters"]
}
```

---

## Running Tests

```bash
npm test
npm run test:coverage
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection URI | — |
| `JWT_SECRET` | JWT signing secret | — |
| `JWT_EXPIRES_IN` | Token expiry | `7d` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window (ms) | `900000` |
| `RATE_LIMIT_MAX` | Max requests per window | `100` |
