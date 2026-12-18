# Obsidian Todo — Task Control

A collaborative full-stack to-do list web application built with Next.js 16 and Supabase. Features an Obsidian Void dark-theme UI with a responsive desktop sidebar and mobile bottom sheet, real-time task management, and drag-and-drop reordering with keyboard/mobile fallback.

## Stack

- **Framework**: Next.js 16 App Router, React 19, TypeScript
- **Auth / Database**: Supabase Auth (email/password) + PostgreSQL with Row Level Security (RLS)
- **Testing**: Vitest + @electric-sql/pglite (in-memory Postgres)
- **API docs**: OpenAPI 3.0.3 (`docs/openapi.yaml`)
- **PWA**: Web App Manifest (`public/manifest.json`)

## Features

- Sign up / login / logout with session persistence
- Create, rename, and delete lists with live `open_count` badges
- Add, edit, complete, and delete items with optional due dates
- Overdue item highlighting
- All / Open / Done filter tabs
- Clear completed items
- Drag-and-drop reordering + keyboard/mobile move buttons
- Responsive desktop sidebar and mobile bottom sheet navigation
- Row Level Security — users only access their own lists/items

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

3. Apply Supabase migrations:
   - `supabase/migrations/0001_init.sql` — lists/items tables with RLS
   - `supabase/migrations/0002_due_dates_and_ordering.sql` — due dates, ordering, `reorder_items()` RPC

4. For instant signup, disable "Confirm email" in Supabase Auth settings (otherwise `signup` will throw until email is confirmed).

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm test` | Run Vitest test suite |
| `npm run typecheck` | TypeScript type checking |

## Documentation

- `docs/BACKEND.md` — Backend guide: API contract, environment, deployment, test account
- `docs/openapi.yaml` — OpenAPI 3.0.3 specification for all `/api` endpoints
