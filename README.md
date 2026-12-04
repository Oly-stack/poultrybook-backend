# PoultryBook Backend

> Backend API for **PoultryBook**, a poultry farm management platform.


## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Getting Started](#getting-started)
6. [Environment Variables](#environment-variables)
7. [Running the App](#running-the-app)
8. [API Documentation](#api-documentation)
9. [Database](#database)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Contributing](#contributing)
13. [Troubleshooting](#troubleshooting)
14. [License](#license)

---

## Overview

PoultryBook Backend provides the REST API that powers the PoultryBook application. It helps farmers record and monitor flocks, feed, egg production, health and mortality, and finances.

**Who is this for?** Frontend/mobile developers consuming the API, and contributors maintaining the service.

## Features

- User registration, login, and role-based access (e.g. admin, farm manager, worker)
- Flock / batch management
- Daily records: feed consumption, egg collection, mortality
- Health and vaccination tracking
- Sales, expenses, and reporting
- Input validation and consistent error responses

## Tech Stack


Runtime / Language      | [Node.js / Java …] 
Framework               | [Express / NestJS / Django / FastAPI / Spring …] 
Database                | [PostgreSQL / MySQL / MongoDB …] |
ORM / ODM               | [Prisma / Sequelize / Mongoose / SQLAlchemy …] |
Auth                    | [JWT / sessions] |
Testing                 | [Jest / Pytest / JUnit …] |

## Project Structure

poultrybook-backend/
├── src/
│   ├── config/          # App and database configuration
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Auth, validation, error handling
│   ├── models/          # Database models / schemas
│   ├── routes/          # Route definitions
│   ├── services/        # Business logic
│   ├── utils/           # Helpers
│   └── app.js           # App entry point
├── tests/
├── .env.example
├── package.json
└── README.md

## Getting Started

### Prerequisites

- [Runtime + version, e.g. Node.js >= 18]
- [Database + version, e.g. PostgreSQL >= 14]
- Git

### Installation


# 1. Clone the repository
git clone https://github.com/Oly-stack/poultrybook-backend.git
cd poultrybook-backend

# 2. Install dependencies
npm install            # EDIT: or pip install -r requirements.txt, etc.

# 3. Create your environment file
cp .env.example .env   # then fill in the values

## Environment Variables


| Variable | Description | Example |
| `PORT` | Port the server listens on | `5000` |
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `DATABASE_URL` | Database connection string | `postgresql://user:pass@localhost:5432/poultrybook` |
| `JWT_SECRET` | Secret used to sign tokens | `a-long-random-string` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |

> **Never commit your `.env` file.** Make sure it is listed in `.gitignore`.

## Running the App

# Development (auto-reload)
npm run dev

# Production
npm start

The API will be available at `http://localhost:5000` (or your configured `PORT`).

Health check: `GET /health`

## API Documentation

Base URL: `http://localhost:5000/api/v1` 

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/auth/register` | Create an account | No |
| POST | `/auth/login` | Log in, receive a token | No |
| GET | `/auth/me` | Get current user | Yes |

### Flocks

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/flocks` | List flocks | Yes |
| POST | `/flocks` | Create a flock | Yes |
| GET | `/flocks/:id` | Get one flock | Yes |
| PUT | `/flocks/:id` | Update a flock | Yes |
| DELETE | `/flocks/:id` | Delete a flock | Yes |

### Example Request

curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "farmer@example.com", "password": "yourPassword"}'

**Response**

json
{
  "token": "<jwt>",
  "user": { "id": 1, "email": "farmer@example.com" }
}


### Authenticated Requests

Send the token in the `Authorization` header:

Authorization: Bearer <jwt>


### Error Format

`json
{
  "status": "error",
  "message": "Descriptive error message"
}
`

| Code | Meaning |
|---|---|
| 400 | Bad request / validation error |
| 401 | Missing or invalid token |
| 403 | Not allowed |
| 404 | Resource not found |
| 500 | Server error |

## Database


# Run migrations
npm run migrate

# Seed sample data (optional)
npm run seed


Main entities: `User`, `Farm`, `Flock`, `DailyRecord`, `Sale`, `Expense`. 

## Testing

```bash
npm test
npm run test:coverage
```

## Deployment

1. Set all environment variables on your host (never hard-code secrets).
2. Run database migrations against the production database.
3. Start the app with `npm start`.
4. Put the app behind HTTPS (e.g. a reverse proxy such as Nginx).



## Contributing

1. Fork the repo and create a branch: `git checkout -b feature/your-feature`
2. Make your changes and add tests
3. Commit with a clear message: `git commit -m "feat: add flock mortality endpoint"`
4. Push and open a Pull Request describing what changed and why

Please follow the existing code style and keep PRs focused.

## Troubleshooting

| Problem | Likely fix |
|---|---|
| App won't start | Check that `.env` exists and all required variables are set |
| Database connection error | Confirm the database is running and `DATABASE_URL` is correct |
| `401 Unauthorized` | Token missing, expired, or malformed in the `Authorization` header |
| Port already in use | Change `PORT` or stop the other process |

## License

Distributed under the [MIT License](LICENSE). <!-- EDIT: confirm -->

## Contact
