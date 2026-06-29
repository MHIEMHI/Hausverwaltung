# Live demo guide

Quick path to present **Hausverwaltung** locally: property-management workspace with admin CRUD and a document library (DMS).

## Before the demo (5 minutes)

Open **three terminals** in the project root:

```bash
bun install
bun run convex:dev        # Terminal 1 — Convex backend
bun run dev               # Terminal 2 — Next.js at http://localhost:3000
bun run storage:local     # Terminal 3 — only if you will upload files live
```

First-time setup: `convex:dev` bootstraps `.env.local` with local Convex URLs.

Optional stress-test library (10k documents, takes a few minutes):

```bash
bun run seed:documents
```

## Demo script (10 minutes)

1. Open **http://localhost:3000** and **sign up** (any email + password).
2. Click **Load demo organization** — creates/joins *Hausverwaltung Demo*, seeds ~48 sample documents, and opens **Documents**.
3. **Documents**
   - Show the library count, scroll rows, expand **Preview** on a PDF/image.
   - Use sidebar filters (contact, property, unit, tag) and pagination.
   - Optional: **Upload document** (requires MinIO terminal running).
4. **Admin** tab — show contacts, properties, units, tags; create or edit one record.
5. **Org switcher** (header) — mention multi-tenant workspaces; second presenter can **Join by name** with `Hausverwaltung Demo`.

## What the demo includes

| Area | Sample data |
|------|-------------|
| Organization | Shared *Hausverwaltung Demo* workspace |
| Admin | 15 contacts, 8 properties, 20 units, 12 tags (grows on first library seed) |
| Documents | 48 files across PDF, image, video, audio, Office, and other types |
| Previews | Inline for PDF/image/video/audio; CDN-hosted for samples (needs internet) |
| Uploads | Real files via MinIO (`bun run storage:local`) |

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Backend not ready | Start `bun run convex:dev` and refresh |
| Empty Documents after joining demo | Click **Load sample documents** in the empty state |
| Upload fails | Run `bun run storage:local` |
| PDF preview blank | Expand preview again (URL refresh); use **Open PDF** fallback |
| Type errors after backend changes | `bun run codegen` |

## Presenter tips

- Press **`d`** on any page to toggle dark mode.
- Sample documents use external preview URLs — keep Wi‑Fi on.
- The demo org is shared: all presenters see the same library after seeding.
- For a clean slate, create a **new organization** instead of using the shared demo.
