# AGENTS.md - Helpdesk Repository

## Project Overview
Monorepo with Bun workspaces: `client` (React/Vite) + `server` (Express/Bun) + `core` (shared zod schemas + types). PostgreSQL + Prisma ORM. Auth via Better Auth.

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
- **API**: Server at `/api/users` (GET list, POST create, PATCH `/:id` update; all admin only); request bodies validated with the shared `createUserSchema`/`updateUserSchema` from `core`. Client uses axios + TanStack Query (`useQuery`/`useMutation`).
- **Roles — use the enum, never string literals**: `Role` is the single source of truth for `"admin"` / `"agent"`. On the server, import `Role` from the generated Prisma client (`server/src/generated/prisma/client`); on the client, import `Role` from `client/src/lib/roles.ts`, which mirrors `enum Role` in `server/prisma/schema.prisma` (the client can't import the generated Prisma client — it pulls in the native query engine). Never compare against a hardcoded role string; use `Role.admin` / `Role.agent`, or `isAdmin(user)` from `client/src/lib/roles.ts` (it also handles the untyped `session.user.role` from Better Auth). Keep the client mirror in sync when the Prisma enum changes.
- **New users are always agents**: `POST /api/users` hardcodes `Role.agent` in `server/src/modules/users/users.service.ts` (the Prisma `Role` enum also defaults to `agent`). This is intentional — never trust a role from the request body, and don't add a role field to the create-user dialog. Admins only come from the seed (`SEED_ADMIN_*`).
- **Editing users**: `PATCH /api/users/:id` is admin-only and validates with the shared `updateUserSchema` from `core`. A blank/absent `password` means "keep the current one" — `updateUser` in `users.service.ts` only hashes and updates `account.password` when a non-empty value is sent, inside the same transaction as the user update. **The role is never editable** (the schema has no `role`, and the service never writes it). Missing user ids reject with Prisma `P2025`, mapped to `404` in `server/src/middleware/error.ts`. On the client, `client/src/components/EditUserDialog.tsx` uses `useForm` + `zodResolver(updateUserSchema)` and is opened from the pencil `Button` in `client/src/components/UsersTable.tsx`; the shared field markup lives in `client/src/components/UserFields.tsx`.
- **HTTP client — axios + TanStack Query**: All client↔server communication goes through **axios** and is wrapped in **TanStack Query** — `useQuery` for reads, `useMutation` for writes. Import `axios` and call `axios.get`/`axios.post`/… **inside** the query/mutation function, passing `{ withCredentials: true }` so the session cookie is sent; **never** use bare `fetch`. Invalidate the relevant query keys after a mutation succeeds. Example: `client/src/components/CreateUserDialog.tsx` submits with `useMutation` whose `mutationFn` does `await axios.post("/api/users", data, { withCredentials: true })`, then `queryClient.invalidateQueries({ queryKey: ["users"] })`.
- **Forms — react-hook-form + zod**: All forms use `react-hook-form` (`useForm` + `register`/`handleSubmit`) validated by a [zod](https://zod.dev) (v4) schema wired in with `zodResolver` from `@hookform/resolvers/zod`; render per-field errors from `formState.errors` and show the server error separately. Submit through **axios + TanStack Query** (see above), not `fetch` or a bare `axios.post` outside a mutation. **Adding a new user** is the canonical example: the "Add user" dialog lives in its own module, `client/src/components/CreateUserDialog.tsx` (`createUserSchema` → `zodResolver` → `handleSubmit` → `useMutation` whose `mutationFn` calls `axios.post("/api/users", data, { withCredentials: true })`), rendered by `client/src/pages/UsersPage.tsx`. Copy that pattern for new forms instead of hand-rolling `useState` validation. Forms only one app needs keep their schema next to the component (e.g. `client/src/pages/LoginPage.tsx`).
- **Shared zod schemas (`core` package)** — any schema used by more than one app, or that validates an API request body on the server *and* the matching client form, is defined **once** in the `core` workspace package and imported by both apps. This is what stops client and server validation from drifting apart.
  - **Define it in `core`**: add the schema to a feature-scoped file under `core/src/` (e.g. `core/src/users.ts`) and re-export it from `core/src/index.ts`. Export the schema *and* its inferred type: `export const createUserSchema = z.object({ ... }); export type CreateUserInput = z.infer<typeof createUserSchema>;` — never hand-write the type. `zod` is a dependency of `core`; import it there, not in the route/page.
  - **Reference it from the server**: `import { createUserSchema } from "core";`, then `const parsed = createUserSchema.safeParse(req.body)` and return `400` with `parsed.error.issues[0]?.message` before touching the DB (see `server/src/routes/users.routes.ts`). Never re-implement the rules by hand — import the schema.
  - **Reference it from the client**: `import { createUserSchema, type CreateUserInput } from "core";` and pass the schema to `zodResolver(createUserSchema)` in `useForm`. Both apps declare `"core": "workspace:*"`; Bun symlinks it into `client/node_modules`/`server/node_modules`. `core/package.json` exports TypeScript source (`./src/index.ts`), which Bun and Vite both consume directly — there is **no build step** for `core`, but run `bun install` after adding a `core` import to a new workspace.
  - **Whitespace-only values are invalid.** Four spaces (or any amount of whitespace) is not an acceptable `name` or `password`. Trim before length checks (`z.string().trim().min(3)`) or reject it explicitly with `.refine((value) => value.trim().length > 0, "... cannot be only spaces")`. Because the schema is shared, this rule is enforced on both sides automatically.
- **Always use React elements, never raw HTML**: Build the UI out of React components/JSX — never hand-write raw HTML markup. Use the primitives in `client/src/components/ui/` (`Card`, `CardHeader`, `CardTitle`, `CardAction`, `CardContent`, `Dialog`, `Button`, `Input`, `Label`) and `react-router`'s `Link` for navigation, rather than bare tags such as `<table>`/`<tr>`/`<td>`, `<button>`, `<input>` or `<a>`. If a component already exists for the job, use it instead of the underlying tag. Example: the users list is a `Card` with one row per user in `CardContent` (`client/src/components/UsersTable.tsx`), not a `<table>`.
- **Env loading**: Server uses `--env-file=.env` flag; Client uses `VITE_API_URL` (defaults to empty string = same origin).
- **Prisma output**: Generated to `server/src/generated/prisma/` (configured in schema.prisma).

## Non-Obvious Gotchas

1. **No `tsc` in client build** - `package.json` uses `vite build` only (TypeScript errors don't fail build).
2. **Better Auth consumes request body** - Express JSON parser skips `/api/auth/*` routes (see `server/src/index.ts:27-30`).
3. **Client proxy** - Vite dev server proxies `/api/*` to backend (check `vite.config.ts`).
4. **Admin user** - Must have `Account` record with `providerId: "credential"` for password login (seed creates this).
5. **`core` is source-only, no build** - the `core` workspace ships raw TypeScript (`"exports": "./src/index.ts"`) so Bun and Vite compile it inline; there is no `dist/`. That means edits to `core` are picked up immediately (Vite HMR included), but a package that only consumes `core` at build time with plain `tsc` needs its own resolution. Adding a `core` import to another workspace requires `bun install` so the symlink exists.
6. **Test deps are version-pinned for Bun** - `jsdom` pinned to v25 and `undici` overridden to v6 in root `package.json`. Newer majors crash Vitest workers under Bun (`Iterator is not defined` / `decompress.js`). Don't bump these without re-running tests.
7. **Don't try/catch in route handlers** - Express 5 auto-forwards rejected promises from async route handlers *and* async middleware, so `throw` in a handler and let it bubble. Map errors once in `server/src/middleware/error.ts` (mounted last in `index.ts`): it returns 409 for Prisma duplicate-email (`P2002`), preserves client-error statuses (e.g. a malformed JSON body → 400), and otherwise logs and returns 500 JSON. Removing that handler means failures fall back to Express's default 500 **HTML** page, which breaks the `{ error }` response shape `getErrorMessage` in the client expects.

## File Patterns

- **Server routes**: `server/src/routes/` — one file per feature, e.g. `users.routes.ts`:
  - `<feature>.routes.ts` — HTTP layer: the Express router, request-body validation and status codes. Mounted in `server/src/index.ts` (`app.use("/api/users", usersRouter)`). Imports its handlers' logic from `modules/<feature>`.
  - `index.ts` — barrel the app imports (`import { usersRouter } from "./routes"`).
- **Server feature modules**: `server/src/modules/<feature>/` — the business/DB layer, e.g. `modules/users/`:
  - `<feature>.service.ts` — Prisma queries and transactions; knows nothing about `req`/`res`. Called by the route file (`import { createUser, listUsers } from "../modules/users"`).
  - `index.ts` — barrel exporting the service functions.
- **Shared server code**: `server/src/middleware/` (cross-feature; e.g. `auth.ts`, `error.ts`), `server/src/db.ts`, `server/src/auth.ts`. Don't put feature logic here.
- **`core` (shared zod schemas + types)**: `core/src/<feature>.ts` — one file per feature (e.g. `core/src/users.ts`), each exporting its schema and the inferred type, re-exported from `core/src/index.ts`. Imported by both apps as `import { ... } from "core"`. See "Shared zod schemas (`core` package)" above. Anything used by *one* app only stays in that app.
- **Client pages**: `client/src/pages/*.tsx` - routed in `App.tsx`. Page-specific components (dialogs, tables etc.) go in sibling modules under `client/src/components/` (e.g. `CreateUserDialog.tsx`, `EditUserDialog.tsx`, `UsersTable.tsx`, and the shared `UserFields.tsx`) rather than bloating the page.
- **UI components**: `client/src/components/ui/` - shadcn/ui-style primitives (`Card`/`CardHeader`/`CardTitle`/`CardAction`/`CardContent`, `Button`, `Input`, `Label`, `Dialog`). Compose screens from these React components instead of hand-rolling raw HTML — use a `Card` with rows in `CardContent` rather than a `<table>`, and `Button`/`Input` rather than bare `<button>`/`<input>`. Example: `client/src/components/UsersTable.tsx` renders the users list as one `Card` (title in `CardHeader`, one row per user in `CardContent`).
- **API client**: call `axios` directly inside TanStack Query functions with `{ withCredentials: true }` (e.g. `axios.get("/api/users", { withCredentials: true })` in `client/src/pages/UsersPage.tsx`). There is no shared axios instance — don't add one.

## Testing

**Component tests (client)** — Vitest + React Testing Library, jsdom env.
- Run: `bun --filter 'client' test` (or `test:components` for `*.test.tsx` only).
- Config: `client/vitest.config.ts`; setup (jest-dom matchers): `client/src/test/setup.ts`.
- Files: colocate as `client/src/**/Name.test.tsx`.
- **Always wrap components that use TanStack Query** with the `renderWithQuery` helper from `@/test/render` (creates a fresh `QueryClient` with `retry: false`). Use `screen`/`waitFor` from `@testing-library/react`, not `render`.
- **Mock axios** (components import `axios` and call `axios.get`/`axios.post` inside TanStack Query functions). Mock `get`/`post` as `vi.fn()`s via `vi.mock("axios", ...)` then `vi.mocked(axios)`.

**Server**: `bun test` (none yet). **E2E**: Playwright in `e2e/` — runs against the dev servers. With Docker, `make test` (Vitest) and `make test-e2e` (Playwright, Chromium baked into `e2e/Dockerfile`) run both suites in containers without local installs.

## Environment Variables (server/.env)
Required: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `OPENAI_API_KEY`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`