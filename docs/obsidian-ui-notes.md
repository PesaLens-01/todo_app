# Obsidian UI notes (original frontend)

Notes from the first version of the UI, kept for reference. The README describes the current app.

A collaborative full-stack to-do list web application built with Next.js 16 and Supabase. Features an Obsidian Void dark-theme UI with a floating **Command Rail** navigation on desktop and a glassmorphic bottom sheet on mobile, real-time task management, drag-and-drop reordering with keyboard/mobile fallback, and demo mode for local exploration without Supabase credentials.

## UI Work Summary

The entire frontend was built from scratch across 12 agent handoff tasks. The backend API routes, Supabase migrations, and tests were already present; the UI layer (layouts, components, pages, design tokens, styles) was entirely created.

### What was built (UI layer only)

| Task | Deliverable |
|------|-------------|
| Task 1 | `package.json`, `tsconfig.json`, `next.config.ts` — project bootstrap config |
| Task 1B | Fixed `tests/helpers/api.ts` Vitest mock hoisting bug; fixed 10 implicit `any` type errors in `src/lib/supabase.ts` and `src/proxy.ts` |
| Task 2 | `src/lib/types.ts` — shared TypeScript interfaces; `src/lib/api-client.ts` — `ApiClientError` class + typed `request<T>` helper + `authApi`/`listsApi`/`itemsApi` |
| Task 3 | `src/app/tokens.css` — Obsidian Void design tokens + `@theme` block; `src/app/globals.css` — Tailwind v4 base layer; `src/app/layout.tsx` — root layout with Inter + JetBrains Mono fonts; `src/app/page.tsx` — redirect to `/lists`; `src/components/ui/Button.tsx`, `Input.tsx`, `ConfirmModal.tsx` — accessible UI primitives |
| Task 4 | `src/components/auth/AuthForm.tsx` — login/signup form with field error mapping and demo credentials hint; `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx` |
| Task 5 | `src/components/layout/Navbar.tsx` — protected app shell with desktop sidebar + mobile bottom sheet; `src/app/(app)/layout.tsx` — app shell wrapper |
| Task 6 | `src/components/lists/CreateListForm.tsx`, `ListCard.tsx`; `src/app/(app)/lists/page.tsx` — lists dashboard with KPI row |
| Task 7 | `src/components/items/AddItemForm.tsx`, `ItemRow.tsx`; `src/app/(app)/lists/[id]/page.tsx` — list detail page |
| Task 8 | `src/components/items/ListToolbar.tsx` — All/Open/Done filter tabs + Clear Completed button; wired into detail page |
| Task 9 | Drag-and-drop reordering (HTML5 DnD + move up/down buttons) in `ItemRow.tsx` and `[id]/page.tsx` |
| Task 10 | `public/manifest.json` — PWA Web App Manifest; rewritten `README.md` |
| Task 11 | `.env.local` demo mode (`NEXT_PUBLIC_DEMO_MODE=true`); `src/proxy.ts` demo bypass; `src/lib/api-client.ts` in-memory/`localStorage` mock store seeded with demo user + 4 lists + 8 items |
| Task 12 | UI polish: `list$s`/`task$s` typo fix; 4-card KPI row on `/lists`; floating Command Rail card (`rounded-[28px]`, `m-4`, vertically centered); lucide-react icons replacing all emojis; amber/emerald/rose themed buttons and badges; scrollable task list region; removed "Back to Lists" button |

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 App Router, React 19, TypeScript |
| Auth / Database | Supabase Auth (email/password) + PostgreSQL with Row Level Security (RLS) |
| Styling | Tailwind CSS v4 (PostCSS), Obsidian Void custom design tokens |
| Icons | lucide-react |
| Testing | Vitest + @electric-sql/pglite (in-memory Postgres) |
| API docs | OpenAPI 3.0.3 (`docs/openapi.yaml`) |
| PWA | Web App Manifest (`public/manifest.json`) |

## Design System (Obsidian Void)

### Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| `--bg-void` | `#060608` | App background |
| `--bg-surface` | `#0e0e12` | Card surfaces |
| `--bg-elevated` | `#15151c` | Elevated surfaces |
| `--bg-glass` | `rgba(14, 14, 18, 0.82)` | Glassmorphism |
| `--accent-amber` | `#ffb347` | Primary actions, active states |
| `--accent-emerald` | `#2dd4bf` | Done/completed states |
| `--accent-danger` | `#ff6b7a` | Delete/destructive actions |
| `--text-primary` | `#ededf2` | Primary text |
| `--text-secondary` | `#9da0a8` | Secondary text |
| `--text-muted` | `#5d6068` | Muted text |

### Theme

- Dark color scheme (`color-scheme: dark`)
- `--touch-target: 44px` minimum for all interactive elements
- Border radii: `6px` (sm), `10px` (md), `14px` (lg), `9999px` (pill)
- Fonts: Inter (sans), JetBrains Mono (mono) via `next/font/google`

## Component Architecture

### Layout

```
src/app/layout.tsx          # Root layout (fonts, metadata, dark flash prevention)
src/app/(app)/layout.tsx    # App shell: full-viewport flex, centered columns
src/components/layout/Navbar.tsx  # Floating Command Rail (desktop) + bottom sheet (mobile)
```

### Pages

| Path | Purpose |
|------|---------|
| `/` | Redirects to `/lists` |
| `/lists` | Lists dashboard with KPI row + list grid |
| `/lists/[id]` | List detail with item CRUD, filters, reordering |
| `/login` | Sign-in form |
| `/signup` | Sign-up form |

### UI Primitives (`src/components/ui/`)

- **Button** — `variant` (primary/secondary/danger/ghost), `size` (sm/md), `loading` state, `aria-busy`
- **Input** — labeled input with inline error (`role="alert"`, `aria-invalid`)
- **ConfirmModal** — accessible dialog (`role="dialog"`, `aria-modal`, Escape/backdrop close)

### Feature Components

- **CreateListForm** — inline horizontal form, client-side validation, `ApiClientError` field mapping
- **ListCard** — two-line list row (title + subtitle), inline rename mode, delete button
- **AddItemForm** — task input + date picker, client-side validation
- **ItemRow** — checkbox toggle, inline edit mode, overdue due-date badge, move up/down buttons, drag handle
- **ListToolbar** — All/Open/Done filter tabs + Clear Completed button

## Key Features

### Navigation

- **Desktop:** Floating Command Rail card (`w-[260px]`, `max-h-[82vh]`, `rounded-[28px]`, `m-4`) vertically centered with sticky outer wrapper. Two-line list rows (title + `X OPEN ITEMS` / `ALL COMPLETED` subtitle), amber active state with vertical accent bar, compact user footer.
- **Mobile:** Floating glassmorphic bottom nav pill (`Lists` / `Menu`), slide-up bottom sheet with drag handle, Escape/backdrop close.

### Task Management

- Add, edit, complete, delete items with live `open_count` badges
- Due dates with overdue highlighting (danger tint when past due and not done)
- Open items always render before done items
- Drag-and-drop reordering (HTML5 Drag and Drop API) + keyboard/mobile move up/down buttons
- Clear completed items with confirmation modal

### List Management

- Create, rename, delete lists with cascade item deletion
- Live `open_count` badges (amber when > 0, muted emerald when 0)
- KPI stats row: Total Lists, Open Tasks, Need Attention, All Clear

### Authentication

- Sign up / login / logout with session persistence
- `NEXT_PUBLIC_DEMO_MODE=true` enables local mock store (no Supabase required)
- Demo credentials: `demo@obsidian.local` / `password123`
- Row Level Security — users only access their own lists/items

### Responsive Design

- Desktop: Command Rail sidebar + full-width main content
- Mobile: Top header bar + floating bottom nav + expandable bottom sheet
- Safe area insets for notch devices (`env(safe-area-inset-*)`)
- `prefers-reduced-motion` support

## Local Setup

### Prerequisites

- Node.js 20+
- npm

### Install

```bash
cd todo_app
npm install
```

### Environment

```bash
cp .env.example .env.local
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for live backend, or set `NEXT_PUBLIC_DEMO_MODE=true` for local demo mode (no credentials needed).

### Supabase Migrations (for live backend)

Apply in order:
1. `supabase/migrations/0001_init.sql` — lists/items tables with RLS
2. `supabase/migrations/0002_due_dates_and_ordering.sql` — due dates, ordering, `reorder_items()` RPC

### Demo Mode

Set `NEXT_PUBLIC_DEMO_MODE=true` in `.env.local`. The app seeds with:
- User: `demo@obsidian.local`
- 4 lists: Warm-Up Challenge, Project Alpha, Daily Groceries, Personal Errands
- 8 items across lists (open, completed, due today, overdue)

All data persists in `localStorage` and resets on clear.

### Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm test` | Run Vitest test suite |
| `npm run typecheck` | TypeScript type checking |

### Verification

- `npm run typecheck` — 0 errors
- `npm test` — 6 test files, 79/79 tests passed
- `npm run build` — Production build succeeds, all 14 routes compiled

## File Structure

```
todo_app/
├── public/
│   └── manifest.json              # PWA Web App Manifest
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout (fonts, metadata)
│   │   ├── globals.css            # Tailwind v4 base + reset (@layer base)
│   │   ├── tokens.css             # Obsidian Void design tokens + @theme
│   │   ├── page.tsx               # Redirect to /lists
│   │   ├── (app)/
│   │   │   ├── layout.tsx         # App shell (full-viewport flex)
│   │   │   ├── lists/
│   │   │   │   ├── page.tsx       # Lists dashboard + KPI row
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx   # List detail + item CRUD
│   │   │   └── (auth)/
│   │   │       ├── login/page.tsx
│   │   │       └── signup/page.tsx
│   │   └── api/                   # Backend API routes (pre-existing)
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   └── ConfirmModal.tsx
│   │   ├── auth/
│   │   │   └── AuthForm.tsx
│   │   ├── lists/
│   │   │   ├── CreateListForm.tsx
│   │   │   └── ListCard.tsx
│   │   ├── items/
│   │   │   ├── AddItemForm.tsx
│   │   │   ├── ItemRow.tsx
│   │   │   └── ListToolbar.tsx
│   │   └── layout/
│   │       └── Navbar.tsx         # Command Rail + bottom sheet
│   ├── lib/
│   │   ├── api-client.ts          # ApiClient + typed API helpers + demo mock store
│   │   ├── types.ts               # Shared TypeScript interfaces
│   │   ├── supabase.ts            # Supabase server client
│   │   ├── auth.ts                # requireUser helper
│   │   ├── env.ts                 # Env validation
│   │   ├── errors.ts              # ApiError + errorResponse
│   │   └── validation.ts          # Input validation
│   ├── tests/                     # 6 test files, 79 tests (pre-existing)
│   └── proxy.ts                   # Next.js middleware auth guard (+ demo bypass)
├── supabase/
│   └── migrations/                # SQL migrations (pre-existing)
├── docs/                          # Backend guide + OpenAPI spec (pre-existing)
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── .env.local                     # Demo mode flag
└── README.md
```

## Known Limitations

- Demo mode data persists in `localStorage` only (cleared on browser data clear)
- No real-time synchronization across devices in demo mode
- Requires Supabase credentials for production/live backend use
- "Confirm email" must be disabled in Supabase Auth for instant signup in live mode

## Repository

- Live URL: https://github.com/PesaLens-01/todo_app.git
- Branch: `feature/ui`
- Commit: `809802d` — feat(ui): complete Obsidian Void UI polish and full-stack Next.js app
