# PoultryBook Backend

Node.js + Express + PostgreSQL + Prisma backend for the PoultryBook capstone project.

## Setup (each teammate runs these)

1. Clone the repo: `git clone <repo-url> && cd poultrybook-backend`
2. Copy env file: `cp .env.example .env`
3. Start Postgres (see team chat for your local DB URL)
4. Install deps: `npm install`
5. Generate Prisma client: `npx prisma generate`
6. Run dev server: `npm run dev`
7. Visit http://localhost:4000/health

## Branching
- `main` is protected
- Work on `feature/<your-name>-<task>`
- Open PRs to `main`

## Team
- Oluchi — Lead, Metrics, Sync
- [Dev 1] — Auth & Users, Farms & Flocks
- [Dev 2] — Daily Logs & Sync
- [Dev 3] — Finance & Inventory