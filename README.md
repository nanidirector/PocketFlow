# PocketFlow

A full-stack personal finance app for tracking expenses and income, with AI-assisted categorization.

## What's inside

The frontend uses React and Vite; the Express backend provides authentication, expense, AI, payment and premium routes. MySQL storage is managed with Sequelize.

## Run locally

Use a recent Node.js version supporting `--env-file-if-exists` and a local MySQL server. Create a database named `pocketflow` on `127.0.0.1`.

Copy `backend/.env.example` to `backend/.env`, set `DB_USER` and `DB_PASSWORD`, and adjust `DB_PORT` if needed. Do not commit credentials.

In `backend/`, run `npm install` and `npm run dev`. The API connects to MySQL and creates missing tables at startup.

In `frontend/`, run `npm install` and `npm run dev`, then open http://localhost:5174.

Vite proxies `/api` and `/password/` to `http://127.0.0.1:3001`; update `frontend/vite.config.js` if you change the backend port. AI and payment integrations may need additional configuration.

## Other scripts

Run `npm test` in `backend/` for backend tests, or `npm run build` in `frontend/` for a production frontend build.
