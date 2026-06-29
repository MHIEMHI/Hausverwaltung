# Hausverwaltung

Property-management app built with **Next.js 16**, **Convex** (via [kitcn](https://github.com/kitcn-dev/kitcn)), **shadcn/ui**, and **Tailwind CSS v4**.

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| [Bun](https://bun.sh) | 1.3.14+ | Package manager (see `packageManager` in `package.json`) |
| [Docker](https://www.docker.com/) | — | Optional; only needed for local document uploads (MinIO) |
| Git | — | For clone, commit, and push |

## Clone and install

```bash
git clone <repository-url>
cd Hausverwaltung
bun install
```

## Run locally

You need **two terminals** for day-to-day development. Add a third only if you want to upload documents.

**Terminal 1 — Convex backend**

```bash
bun run convex:dev
```

On **first setup**, use this instead so kitcn bootstraps `.env.local`:

```bash
bun run convex:dev:kitcn
```

**Terminal 2 — Next.js frontend**

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Terminal 3 — local file storage (optional)**

Required only for live document uploads in the demo:

```bash
bun run storage:local
```

Stop MinIO with `bun run storage:local:down`.

### Environment

`.env.local` is gitignored and created automatically when you run Convex for the first time. Typical local values:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_CONVEX_URL` | Convex client URL (default: `http://127.0.0.1:3210`) |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Convex HTTP/site URL (default: `http://127.0.0.1:3211`) |
| `NEXT_PUBLIC_SITE_URL` | App URL (default: `http://localhost:3000`) |
| `CONVEX_DEPLOYMENT` | Deployment id (set by kitcn/Convex CLI) |

Do **not** commit `.env.local` or other `.env*` files.

### Try the demo

See [DEMO.md](./DEMO.md) for a presenter walkthrough. Quick path:

1. Start Convex + Next.js (see above).
2. Sign up at [http://localhost:3000](http://localhost:3000).
3. Click **Load demo organization** — creates/joins *Hausverwaltung Demo*, seeds ~48 sample documents, and opens **Documents**.

### Seed data locally

| Method | When to use | What it loads |
|--------|-------------|---------------|
| **Load demo organization** (UI at `/orgs`) | Default for new developers and demos | Demo org + 15 contacts, 8 properties, 20 units, 12 tags, ~48 documents |
| **Load sample documents** (Documents empty state) | Joined the demo org but the library is empty | Same ~48-document preset for the active org |
| **`bun run seed:documents`** (CLI) | Stress-testing filters/pagination | 10,000 seed documents into the demo org (requires `convex:dev` running and demo org created first) |

**CLI seed prerequisites:** sign in once and click **Load demo organization** (or create any org) so a workspace exists. Then, with `bun run convex:dev` running:

```bash
bun run seed:documents
```

The script is idempotent — it skips work if the target org already has 10k seed documents. Refresh document counts after a large seed:

```bash
bun run refresh:document-counts
```

Sample document previews use external CDN URLs (internet required). User uploads need MinIO (`bun run storage:local`).

## Useful scripts

```bash
bun run typecheck   # TypeScript (app + Convex)
bun run lint        # ESLint
bun run build       # Production build
bun run codegen     # Regenerate CRPC/API types after backend changes
bun run seed:documents          # 10k stress-test library (see above)
bun run refresh:document-counts # Recompute org document counts
bun test            # Run tests
```

## Git workflow

### First-time push (new clone or new remote)

If the repo has no remote yet:

```bash
git remote add origin <repository-url>
git push -u origin master
```

Use `main` instead of `master` if that is your default branch.

### Day-to-day changes

```bash
# See what changed
git status
git diff

# Create a feature branch (recommended)
git checkout -b feature/my-change

# Stage and commit
git add .
git commit -m "Describe what you changed and why"

# Push to the remote
git push -u origin feature/my-change
```

Open a pull request on GitHub/GitLab, or merge locally and push the target branch:

```bash
git checkout master
git merge feature/my-change
git push origin master
```

### What not to commit

These are ignored by `.gitignore` and should stay local:

- `.env*` — secrets and local Convex URLs
- `node_modules/`, `.next/`, `.convex/` — generated or installed artifacts

## Deploy

- **Convex:** `bun run kitcn deploy` (see `kitcn deploy --help`)
- **Next.js:** `bun run build` then `bun run start` with production env vars set
- **Document storage (production):** [deploy/oracle-cloud/README.md](./deploy/oracle-cloud/README.md)

## More docs

| Doc | Contents |
|-----|----------|
| [DEMO.md](./DEMO.md) | Live demo script |
| [AGENTS.md](./AGENTS.md) | Architecture and conventions for contributors |
| [deploy/oracle-cloud/README.md](./deploy/oracle-cloud/README.md) | Production MinIO on Oracle Cloud |
