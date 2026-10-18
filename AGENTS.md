# AGENTS.md - Helpdesk Repository

## Project Overview
Monorepo with Bun workspaces: `client` (React/Vite) + `server` (Express/Bun). PostgreSQL + Prisma ORM. Auth via Better Auth.

## Key Commands

```bash
# Install deps
bun install

# Dev servers (run in separate terminals)
bun --filter 'server' dev   # port 3002
bun --filter 'client' dev   # port 5174

# Build client only
bun --filter 'client' build

# Typecheck all packages
bun --filter '*' typecheck

# Database
cd server && bunx prisma migrate dev
cd server && bunx prisma db seed

# Component tests (client, Vitest)
bun --filter 'client' test              # all client tests
bun --filter 'client' test:components   # only *.test.tsx
bun --filter 'client' test:watch        # watch mode

# E2E tests
bunx playwright test
```

## Architecture Notes

- **Auth**: Better Auth with email/password. Signup disabled (`disableSignUp: true`). Admin seeded via `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` in `.env`.
- **Admin middleware**: `server/src/middleware/auth.ts` exports `requireAdmin` - checks `session.user.role === Role.admin`.
- **Frontend route guards**: `App.tsx` has `AdminRoute` wrapper protecting `/users` page.
- **API**: Server at `/api/users` (GET, admin only). Client uses axios + TanStack Query (`useQuery`).
- **Roles — use the enum, never string literals**: `Role` is the single source of truth for `"admin"` / `"agent"`. On the server, import `Role` from the generated Prisma client (`server/src/generated/prisma/client`); on the client, import `Role` from `client/src/lib/roles.ts`, which mirrors `enum Role` in `server/prisma/schema.prisma` (the client can't import the generated Prisma client — it pulls in the native query engine). Never compare against a hardcoded role string; use `Role.admin` / `Role.agent`, or `isAdmin(user)` from `client/src/lib/roles.ts` (it also handles the untyped `session.user.role` from Better Auth). Keep the client mirror in sync when the Prisma enum changes.
- **New users are always agents**: `POST /api/users` hardcodes `Role.agent` in `server/src/modules/users/users.service.ts` (the Prisma `Role` enum also defaults to `agent`). This is intentional — never trust a role from the request body, and don't add a role field to the create-user dialog. Admins only come from the seed (`SEED_ADMIN_*`).
- **Data fetching**: Always use TanStack Query (`useQuery`/`useMutation`) with axios. Axios instance in `client/src/lib/api.ts` or inline with `withCredentials: true`.
- **Data validation**: Use [zod](https://zod.dev) (v4, already a dependency in `client`). Define a schema next to the component that uses it, export/infer the type with `z.infer<typeof schema>` rather than hand-writing it, and wire it to forms via `zodResolver` from `@hookform/resolvers/zod`. Existing examples: `client/src/pages/LoginPage.tsx`, `client/src/pages/UsersPage.tsx`. When adding validation on the server, add `zod` to `server/package.json` and `schema.parse`/`safeParse` request bodies before touching the DB.
  - **Whitespace-only values are invalid.** Four spaces (or any amount of whitespace) is not an acceptable `name` or `password`. Trim before length checks (`z.string().trim().min(3)`) or reject it explicitly with `.refine((value) => value.trim().length > 0, "... cannot be only spaces")`. Apply the same rule server-side (`server/src/modules/users/users.routes.ts`) since client validation is bypassable.
- **Env loading**: Server uses `--env-file=.env` flag; Client uses `VITE_API_URL` (defaults to empty string = same origin).
- **Prisma output**: Generated to `server/src/generated/prisma/` (configured in schema.prisma).

## Non-Obvious Gotchas

1. **No `tsc` in client build** - `package.json` uses `vite build` only (TypeScript errors don't fail build).
2. **Better Auth consumes request body** - Express JSON parser skips `/api/auth/*` routes (see `server/src/index.ts:27-30`).
3. **Client proxy** - Vite dev server proxies `/api/*` to backend (check `vite.config.ts`).
4. **Admin user** - Must have `Account` record with `providerId: "credential"` for password login (seed creates this).
5. **No core/ shared package yet** - despite README mentioning it, types are duplicated or imported from server generated Prisma client.
6. **Test deps are version-pinned for Bun** - `jsdom` pinned to v25 and `undici` overridden to v6 in root `package.json`. Newer majors crash Vitest workers under Bun (`Iterator is not defined` / `decompress.js`). Don't bump these without re-running tests.
7. **Don't try/catch in route handlers** - Express 5 auto-forwards rejected promises from async route handlers *and* async middleware, so `throw` in a handler and let it bubble. Map errors once in `server/src/middleware/error.ts` (mounted last in `index.ts`): it returns 409 for Prisma duplicate-email (`P2002`), preserves client-error statuses (e.g. a malformed JSON body → 400), and otherwise logs and returns 500 JSON. Removing that handler means failures fall back to Express's default 500 **HTML** page, which breaks the `{ error }` response shape `getErrorMessage` in the client expects.

## File Patterns

- **Server feature modules**: `server/src/modules/<feature>/` — one folder per feature, e.g. `modules/users/`:
  - `<feature>.routes.ts` — HTTP layer: the router, request-body validation and status codes. Mounted in `index.ts` (`app.use("/api/users", usersRouter)`).
  - `<feature>.service.ts` — business/DB layer: Prisma queries and transactions; knows nothing about `req`/`res`.
  - `index.ts` — barrel the app imports (`import { usersRouter } from "./modules/users"`).
- **Shared server code**: `server/src/middleware/` (cross-feature; e.g. `auth.ts`, `error.ts`), `server/src/db.ts`, `server/src/auth.ts`. Don't put feature logic here.
- **Client pages**: `client/src/pages/*.tsx` - routed in `App.tsx`
- **UI components**: `client/src/components/ui/` - shadcn/ui style
- **API client**: `client/src/lib/api.ts` (axios instance) or inline in pages

## Testing

**Component tests (client)** — Vitest + React Testing Library, jsdom env.
- Run: `bun --filter 'client' test` (or `test:components` for `*.test.tsx` only).
- Config: `client/vitest.config.ts`; setup (jest-dom matchers): `client/src/test/setup.ts`.
- Files: colocate as `client/src/**/Name.test.tsx`.
- **Always wrap components that use TanStack Query** with the `renderWithQuery` helper from `@/test/render` (creates a fresh `QueryClient` with `retry: false`). Use `screen`/`waitFor` from `@testing-library/react`, not `render`.
- **Mock axios** (components call `axios.create()` then `.get()`). Mock so `create` returns an object whose `get` is a `vi.fn()`; import via `vi.mock("axios", ...)` then `vi.mocked(axios)`.

**Server**: `bun test` (none yet). **E2E**: Playwright in `e2e/` — requires running dev servers.

## Environment Variables (server/.env)
Required: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `OPENAI_API_KEY`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`