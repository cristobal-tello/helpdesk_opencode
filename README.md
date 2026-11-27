# Helpdesk

An AI-powered ticket management system that automatically classifies, responds to, and routes support tickets.

## Features

- Receive support emails and create tickets via SendGrid inbound parse
- AI-powered ticket classification (General Question, Technical Question, Refund Request)
- AI-suggested replies and summaries
- Ticket list with filtering and sorting
- Ticket detail view with reply thread
- User management (admin only)
- Dashboard with stats

## Tech Stack

- **Frontend**: React, TypeScript, Vite, shadcn/ui, TanStack Query
- **Backend**: Express 5, TypeScript, Bun
- **Database**: PostgreSQL, Prisma ORM
- **AI**: OpenAI GPT via Vercel AI SDK
- **Auth**: Better Auth (email/password, database sessions)
- **Job Queue**: pg-boss
- **Error Tracking**: Sentry
- **Email**: SendGrid (inbound + outbound)

## Project Structure

```
client/   - React frontend (Vite)
server/   - Express backend
core/     - Shared code (Zod schemas, types, constants)
e2e/      - Playwright E2E tests
```

## Prerequisites

- [Bun](https://bun.sh) (runtime and package manager)
- PostgreSQL

## Getting Started

### Option A: Using Docker & Make (Recommended - Fully Decoupled)

To run the entire stack (PostgreSQL, Express backend, and React client) using Docker without installing dependencies locally:

1. **Start all services**:
   ```bash
   make up        # same as `make dev`; always rebuilds
   ```

2. **Seed the initial admin user** (in a separate terminal, once the server is healthy):
   ```bash
   make seed
   ```

3. **Access the application**:
   - Frontend (Client): http://localhost:5174
   - Backend API: http://localhost:3002/api/health

Useful commands:

| Command | What it does |
|---|---|
| `make down` | Stop the stack (keeps data) |
| `make logs` | Follow the logs |
| `make db` | Open `psql` against this project's database |
| `make test` | Run the Vitest component tests in a container |
| `make test-e2e` | Run the Playwright suite against the stack (Chromium included in the image) |
| `make clean` | Remove everything, including the database volume |

> On first run, `make up` copies `.env.docker.example` to `.env.docker` automatically.
> Dependencies are installed inside the image (`bun install --frozen-lockfile`), so
> after changing `bun.lock`/`package.json` you just run `make up` again: there are no
> node_modules volumes that can go stale.

**Tests without installing anything locally**

```bash
make test       # Vitest + React Testing Library (client)
make test-e2e   # Playwright: builds the Playwright image, starts the stack,
                # runs `bunx playwright test` and stops everything when it finishes
```

The HTML report and traces are written to `e2e/playwright-report` and
`e2e/test-results` on the host. The first `make test-e2e` downloads Chromium and
its OS dependencies, so that build takes a few minutes (it is cached afterwards).

**Isolation from other projects on the same machine**

This stack is self-contained, so it can run next to other projects that also use PostgreSQL:

- Compose namespaces everything under the `helpdesk` project: its own network
  (`helpdesk_default`), volumes (`helpdesk_pgdata`, `helpdesk_server_generated`)
  and containers. No `container_name` is pinned, so a second copy can run with
  `COMPOSE_PROJECT_NAME`/`-p` or `make up PROJECT=helpdesk2`.
- **The database is not published on the host.** It is only reachable from the
  `helpdesk` network, so it cannot collide with another project's Postgres on
  5432. Use `make db` (or `docker compose --env-file .env.docker exec db psql -U
  postgres -d helpdesk`) instead of a local client.
- Each project can use its own database name and credentials via
  `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` in `.env.docker`; Compose
  derives `DATABASE_URL` from them so the two can never drift. They are applied
  only when the data volume is first created (use `make clean` to change them).
- Host ports are configurable in `.env.docker`: set `SERVER_PORT` / `CLIENT_PORT`
  if 3002/5174 are already taken, and keep `BETTER_AUTH_URL` and
  `TRUSTED_ORIGINS` in sync.
- Only source paths are bind-mounted (`server/src`, `server/prisma`,
  `client/src`, `client/public`, `index.html`, `vite.config.ts`, …). The whole
  `server/` and `client/` directories are **not** mounted, so `server/.env` and
  `client/.env` are never visible inside the containers: `.env.docker` is the only
  configuration source. Changes to manifests or config files require `make up`.

> The Prisma client for Alpine (musl) is generated inside the `server` container
> and stored in the `helpdesk_server_generated` volume, never in `./server`. This
> keeps the Debian engine used by `bun run dev` on the host intact.
>
> Containers run as the non-root `bun` user (uid/gid 1000, the default Linux user),
> so bind-mounted files stay owned by your user.

---

### Option B: Local Setup

1. **Install dependencies**

   ```bash
   bun install
   ```

2. **Set up environment variables**

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

   Edit `server/.env` and fill in the required values. At minimum:
   - `DATABASE_URL` - PostgreSQL connection string
   - `BETTER_AUTH_SECRET` - generate with `openssl rand -base64 32`
   - `OPENAI_API_KEY` - for AI features

3. **Set up the database**

   ```bash
   cd server
   bunx prisma migrate dev
   bunx prisma db seed
   ```

4. **Start the dev servers**

   ```bash
   # Terminal 1 - backend
   cd server && bun run dev

   # Terminal 2 - frontend
   cd client && bun run dev
   ```

   The client runs on `http://localhost:5174` and proxies API requests to the server on port 3002.

### Required Environment Variables (Production)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string (auto-provided by Railway) |
| `BETTER_AUTH_SECRET` | Auth secret key |
| `BETTER_AUTH_URL` | App URL (e.g. `https://yourapp.up.railway.app`) |
| `TRUSTED_ORIGINS` | Same as `BETTER_AUTH_URL` |
| `WEBHOOK_SECRET` | For inbound email webhook verification |
| `OPENAI_API_KEY` | OpenAI API key for AI features |
| `SENDGRID_API_KEY` | SendGrid API key for outbound email |
| `SENDGRID_FROM_EMAIL` | Verified sender email address |
| `SEED_ADMIN_EMAIL` | Initial admin user email |
| `SEED_ADMIN_PASSWORD` | Initial admin user password |

Optional: `SENTRY_DSN`, `SENTRY_ENVIRONMENT`