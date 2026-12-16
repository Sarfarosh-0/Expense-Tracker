# **Expense Tracker**

A personal finance management web application designed to help users track daily income and expenses, manage budgets, monitor spending habits, and gain insights into their financial activities. Developed as a University Final Year Project.

## Tech Stack

- **Client:** React, TypeScript, Vite
- **Server:** Node.js with Express, TypeScript
- **Database:** MongoDB Atlas
- **Tooling:** ESLint, Prettier, Vitest, GitHub Actions

## Prerequisites

- **Node.js 24.x (LTS)** — pinned through `engines` in `package.json`
- **npm** — the repository uses npm workspaces and a single root `package-lock.json`

## Getting Started

1. Install dependencies from the repository root:

   ```powershell
   npm ci
   ```

2. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

   Fill in the values described in [Environment Variables](#environment-variables). `.env` is ignored by Git and must never be committed.

3. Start the API and client in separate terminals:

   ```powershell
   npm run dev:server
   ```

   ```powershell
   npm run dev:client
   ```

   - Express: `http://localhost:3000`
   - Vite: `http://localhost:5173` — `/api` requests are proxied to Express

4. Verify the health endpoint:

   `http://localhost:3000/api/v1/health` returns `{"status":"ok"}`.

### Production build locally

```powershell
npm run build
npm start
```

Express serves the built React app from `client/dist` and the API from the same origin. `PORT` defaults to `3000` locally; Render supplies its own port in production.

## Environment Variables

`.env.example` lists the supported variables. Real values belong only in your local `.env` file or in Render's environment settings — never in tracked files.

| Variable        | Local development             | Production (Render)       | Purpose                                                                                                                                                   |
| --------------- | ----------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`   | Set in `.env`                 | Set in Render Environment | MongoDB Atlas connection string for the `expense_tracker` database. Include `/expense_tracker` before any `?` query parameters. Secret — never commit it. |
| `JWT_SECRET`    | Set in `.env`                 | Set in Render Environment | Secret used to sign JWT session tokens. Use a long random value, for example: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `NODE_ENV`      | `development`                 | `production`              | Runtime environment. Tests use `test`.                                                                                                                    |
| `CLIENT_ORIGIN` | `http://localhost:5173`       | Leave unset               | Frontend origin used only for local development. Production uses a single origin, so no separate client origin is configured.                             |
| `PORT`          | Optional — defaults to `3000` | Leave unset               | Port the Express server listens on. Render supplies its own port (default `10000`).                                                                       |

**Security:** never commit `.env`, database passwords, JWT secrets, or Render environment values. Rotate any credential that is exposed.

## Password Hashing

Passwords use **bcrypt at cost 10**. In Phase 0 the cost-12 login time was measured on the Render free instance (17 Dec 2026, Node v24.24.0, linux x64, 3 rounds):

- hash: median 1503.02 ms (mean 1505.18 ms)
- compare: median 1499.46 ms (mean 1530.71 ms)

At about 1.5 seconds per compare on the free tier, cost 12 is too slow, so the SRS-approved fallback to cost 10 applies. Cost 10 is about 4x faster (local cost-10 compare median 195.42 ms; Render expected about 0.38 s). Run `npm run measure:bcrypt` to measure; add `--workspace @expense-tracker/server -- --cost=12` to compare against cost 12.

## Scripts

| Command                  | Description                                      |
| ------------------------ | ------------------------------------------------ |
| `npm run dev:client`     | Start the Vite development server                |
| `npm run dev:server`     | Start Express with TypeScript watch mode         |
| `npm run build`          | Build the client and server for production       |
| `npm start`              | Start the built Express server                   |
| `npm test`               | Run client and server tests with Vitest          |
| `npm run typecheck`      | Run TypeScript type-checking for both workspaces |
| `npm run lint`           | Run ESLint for both workspaces                   |
| `npm run format`         | Format the repository with Prettier              |
| `npm run format:check`   | Check formatting without changing files          |
| `npm run measure:bcrypt` | Measure bcrypt cost-10 hash/compare timing       |

## Git Workflow

This project uses one GitHub repository and three branch types.

| Branch      | Purpose                                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------- |
| `main`      | Production branch. Receives merges only from `dev`. A merge into `main` triggers the production deployment. |
| `dev`       | Integration branch. All feature work lands here first through pull requests.                                |
| `feature/*` | Short-lived branches created from `dev` for one logical change (for example, `feature/transactions`).       |

### Workflow

1. Create a `feature/*` branch from `dev`.
2. Make the change using [Conventional Commits](https://www.conventionalcommits.org/) (for example, `feat: add budget copy endpoint`).
3. Push the feature branch and open a pull request into `dev`.
4. Wait for the GitHub Actions checks (install, lint, formatting, type-check, test) to pass, then review and merge the pull request.
5. Test and review the integrated work on `dev`.
6. When `dev` is ready for release, open a pull request from `dev` into `main`.
7. Merge into `main` after CI passes; production deployment is triggered from `main`.

Branch protection should remain enabled on both `main` and `dev`, requiring pull requests and passing `CI` checks. Do not bypass protection or push directly for normal changes; use the pull request workflow above.

## Deployment (Render)

Production is one Render Web Service that serves both the API and the built React app from a single origin.

- **Build Command:** `npm ci --include=dev && npm run build`
- **Start Command:** `npm start`
- **Environment:** set `MONGODB_URI`, `JWT_SECRET`, and `NODE_ENV=production`; leave `PORT` and `CLIENT_ORIGIN` unset.
- **Health check:** `/api/v1/health`
- **Auto-Deploy:** keep Render Auto-Deploy set to **On Commit** so merges into `main` deploy automatically.
