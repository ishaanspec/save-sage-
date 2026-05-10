# SaveSage

SaveSage is a full-stack rewards intelligence app with a Vite + React frontend and an Express + Postgres backend.

## Prerequisites

- Node.js 18+
- SQLite (default local dev) or Postgres 14+

## Setup

1) Install frontend dependencies

```
npm install
```

2) Install backend dependencies

```
cd backend
npm install
```

3) Configure backend environment

```
cp .env.example .env
```

Update `DATABASE_URL` and `JWT_SECRET` in [backend/.env](backend/.env).
SQLite local dev uses `file:./dev.db` by default.

4) Initialize the database

```
npm run prisma:generate
npm run prisma:migrate
```

## Run locally

1) Start the backend API

```
cd backend
npm run dev
```

2) Start the frontend

```
cd ..
npm run dev
```

The frontend expects the API at `http://localhost:5174`. To override, set `VITE_API_URL` in a frontend `.env` file.
