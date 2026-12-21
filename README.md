# todo

A to-do list web app with user accounts, built by the PesaLens team for the ATF AI Challenge warm-up. People sign up, keep their own lists, and work through items with due dates, filters and drag-to-reorder.

Live app: https://pesalens-todoapp.vercel.app

## Features

- **Accounts:** sign up, log in, log out. The session persists across reloads, signed-out visitors are sent to the login page, and a password can be reset by email.
- **Lists:** create, rename and delete (with a confirmation). Each list shows how many items are still open. Everyone sees only their own lists.
- **Items:** add, edit, tick and untick, delete. Done items are struck through. Items can have a due date, and overdue ones are highlighted.
- **Order and filters:** drag an item by its grip (works with a finger), or use the arrow buttons. Filter a list by All, Open or Done, and clear the completed items in one tap.
- **Also:** dark mode that follows the system or a toggle, a layout built for phones, keyboard use throughout, and screen-reader labels.

Not built: sharing a list with another user, and sign-in with Google or GitHub.

## Stack

Next.js 16 (App Router) and React 19, TypeScript, Tailwind CSS v4. Supabase provides authentication and the Postgres database, with row-level security so users can only reach their own rows. The API routes live in the same Next.js app, so one deployment serves everything. Tests use Vitest.

## Run it locally

You need Node.js 20 or newer and a free [Supabase](https://supabase.com) project.

**1. Install**

```bash
git clone https://github.com/PesaLens-01/todo_app.git
cd todo_app
npm install
```

**2. Set up Supabase**

In your Supabase project:

1. Open the **SQL Editor** and run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_due_dates_and_ordering.sql`, in that order.
2. Under **Authentication, Sign In / Providers**, make sure **Email** is enabled and **Confirm email** is turned off.
3. Under **Authentication, URL Configuration**, add `http://localhost:3000/auth/callback` to **Redirect URLs**. This makes the password-reset link work.

**3. Add your keys**

```bash
cp .env.example .env.local
```

Fill in `.env.local` with the **Project URL** and the **publishable key** from Supabase under Project Settings, API:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Never use the secret or service-role key in this app. It bypasses the security rules, and `.env.local` is git-ignored so keys stay out of the repo.

**4. Start it**

```bash
npm run dev
```

Open http://localhost:3000. On Android with Termux, Turbopack is not supported, so run `npx next dev --webpack` instead.

### Try it without Supabase

Set `NEXT_PUBLIC_DEMO_MODE=true` in `.env.local`. The app then uses sample data kept in the browser, with no account or database needed. Log in with any email and password.

## Tests

```bash
npm test            # API, validation and database migration tests
npm run typecheck
```

GitHub Actions runs the type check, the tests and a build on every push (`.github/workflows/ci.yml`).

## Deploy

The app is set up for Vercel:

1. Import the repository in Vercel. It detects Next.js on its own.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as environment variables for Production and Preview.
3. Deploy, then in Supabase set **Site URL** to the live address and add `https://YOUR-LIVE-ADDRESS/auth/callback` under **Redirect URLs**.

## Project layout

```
src/app/            pages and the /api routes
src/components/     UI components
src/lib/            API client, validation, Supabase helpers, drag-to-reorder hook
supabase/           database migrations
tests/              API and migration tests
docs/               backend guide, OpenAPI spec, original UI notes
```

The API is documented in [docs/BACKEND.md](docs/BACKEND.md) and [docs/openapi.yaml](docs/openapi.yaml).
