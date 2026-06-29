<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Hausverwaltung — agent guide

Property-management app boilerplate: **Next.js 16** (App Router, Turbopack) + **Convex** via **kitcn** + **shadcn/ui** + **Tailwind CSS v4**.

## Quick start

Package manager is **Bun** (`packageManager: bun@1.3.14`). Run **two terminals**:

```bash
bun run convex:dev   # local Convex backend (use convex:dev:kitcn on first setup for .env bootstrap)
bun run dev          # Next.js at http://localhost:3000
bun run storage:local  # MinIO — only needed for live upload demo
```

**Live demo:** see [DEMO.md](./DEMO.md) — sign up → **Load demo organization** → Documents library with ~48 sample files.

First-time setup:

```bash
bun install
```

`.env.local` is required (gitignored). It is created automatically by `kitcn dev` on first run. Expected keys:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_CONVEX_URL` | Convex client URL (local default: `http://127.0.0.1:3210`) |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Convex HTTP/site URL (local default: `http://127.0.0.1:3211`) |
| `NEXT_PUBLIC_SITE_URL` | Public app URL (default: `http://localhost:3000`) |
| `CONVEX_DEPLOYMENT` | Deployment id (set by kitcn/convex CLI) |

Other useful scripts:

```bash
bun run typecheck   # tsc for app + convex/functions
bun run codegen     # kitcn codegen (regenerate CRPC/API types)
bun run lint        # eslint
bun run build       # production build
```

## Architecture

```
Browser (React 19)
  └─ AppConvexProvider (kitcn/react + TanStack Query)
       └─ CRPCProvider — typed client calls to Convex
            └─ Convex backend (queries/mutations/actions)

Server Components (optional)
  └─ caller / crpc from lib/convex/rsc.tsx — server-side CRPC + prefetch
```

- **Frontend**: `app/` — Next.js App Router pages and layouts.
- **Backend**: `convex/functions/` — Convex functions (queries, mutations, HTTP).
- **Shared API types**: `convex/shared/` — imported as `@convex/*` (see `tsconfig.json` paths).
- **kitcn lib**: `convex/lib/` — CRPC init, env helpers; configured in `kitcn.json`.
- **Generated** (do not edit): `convex/functions/_generated/`, `convex/functions/generated/`.

## Key files

| Path | Role |
|---|---|
| `app/layout.tsx` | Root layout — fonts, ThemeProvider, Convex providers |
| `components/providers.tsx` | Wires `AppConvexProvider` + `HydrateClient` |
| `lib/convex/convex-provider.tsx` | Client Convex + QueryClient + CRPC |
| `lib/convex/crpc.tsx` | `useCRPC()` hook for client components |
| `lib/convex/rsc.tsx` | Server `caller`, `crpc`, `prefetch`, `HydrateClient` |
| `lib/convex/server.ts` | Server caller factory |
| `convex/functions/schema.ts` | Database schema (kitcn ORM) |
| `convex/lib/crpc.ts` | `publicQuery`, `publicMutation`, `router`, etc. |
| `convex/functions/http.ts` | Hono HTTP router (extend via kitcn plugins) |
| `kitcn.json` | kitcn paths (`lib`, `shared`, `env`) |
| `convex.json` | Convex functions dir + static codegen flags |

## Example: messages CRUD

Demo feature at **`/convex`** (`app/convex/page.tsx`):

- **Schema**: `messages` table in `convex/functions/schema.ts`
- **Backend**: `convex/functions/messages.ts` — `list` query, `create` mutation
- **Frontend**: `useCRPC()` + TanStack Query (`useQuery` / `useMutation`)

Pattern for new backend endpoints:

1. Add table to `convex/functions/schema.ts` if needed.
2. Create `convex/functions/<name>.ts` using `publicQuery` / `publicMutation` from `convex/lib/crpc.ts`.
3. Run `bun run codegen` (or keep `convex:dev` running — it watches).
4. Call from client: `crpc.<module>.<fn>.queryOptions()` / `.mutationOptions()`.
5. Call from server: `caller.<module>.<fn>()` or `crpc` proxy in RSC.

## UI

- **shadcn/ui** components live in `components/ui/` (see `components.json`).
- Add components: `npx shadcn@latest add <component>`
- **Dark mode**: `next-themes` via `components/theme-provider.tsx` (press `d` on home page).
- Styling: Tailwind v4 in `app/globals.css`, utility `cn()` in `lib/utils.ts`.

## Conventions

- Path alias `@/*` → project root; `@convex/*` → `convex/shared/*`.
- Client components that use Convex hooks must have `'use client'`.
- Use Zod for CRPC input/output schemas on the backend.
- Do not hand-edit files under `convex/functions/_generated/` or `convex/functions/generated/`.
- Env on Convex side: `convex/lib/get-env.ts` (extend `envSchema` there).

## Troubleshooting

| Symptom | Fix |
|---|---|
| `/convex` shows "Backend not ready" | Start `bun run convex:dev` and refresh |
| Type errors after new Convex functions | Run `bun run codegen` |
| Missing `.env.local` | Run `bun run convex:dev` once; it bootstraps local Convex |
| `migration up failed in dev` | Usually non-blocking on first run; try `bun run kitcn migrate up` |
| Port 3000 in use | Stop other Next.js instances or change port: `next dev -p 3001` |
| Document upload CORS error | Local: `bun run storage:local`. Production: set `APP_ORIGIN` in `deploy/oracle-cloud/.env` to match `SITE_URL`, then `docker compose up -d --force-recreate minio-init` on the VM |
| Presigned preview link expired | Call `documents.actions.refreshPreviewUrl` (links expire after 7 days) |

## Document storage (Oracle Cloud + MinIO)

| Environment | Backend | Config |
|---|---|---|
| Local | MinIO (`bun run storage:local`) | Defaults in `.env.local` / `convex/.env` |
| Production | [Oracle Cloud Always Free + MinIO](deploy/oracle-cloud/README.md) | Caddy TLS on `STORAGE_DOMAIN`, `S3_FORCE_PATH_STYLE=true` |

Set all `S3_*` variables in the **Convex** dashboard for production. Use `./deploy/oracle-cloud/print-convex-env.sh` on the VM after `docker compose up`. Preview URLs are presigned GET links (7-day TTL).

## Deploy

- Convex: `bun run kitcn deploy` (see `kitcn deploy --help`)
- Next.js: standard `bun run build` + `bun run start`; set production env vars for Convex URLs.
