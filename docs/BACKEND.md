# Backend guide

The API lives in `src/app/api` inside the same Next.js app as the frontend, so one Vercel deploy serves both. Every endpoint is JSON under `/api`. The full contract is `docs/openapi.yaml`.

## Frontend / UI

Call the API with plain `fetch('/api/...')`. Supabase sets the session cookies on signup and login, and the browser sends them back on its own.

| Action | Request | Success |
| --- | --- | --- |
| Sign up | `POST /api/auth/signup` `{ email, password }` | 201 `{ id, email }`, signed in |
| Log in | `POST /api/auth/login` `{ email, password }` | 200 `{ id, email }` |
| Log out | `POST /api/auth/logout` | 204 |
| Who am I | `GET /api/auth/me` | 200 `{ id, email }` |
| All lists | `GET /api/lists` | 200 `[{ id, name, open_count, created_at }]` |
| New list | `POST /api/lists` `{ name }` | 201 list |
| Rename list | `PATCH /api/lists/{id}` `{ name }` | 200 list |
| Delete list | `DELETE /api/lists/{id}` | 204 |
| Items in a list | `GET /api/lists/{id}/items` | 200 `[{ id, list_id, text, done, due_date, created_at }]` |
| Add item | `POST /api/lists/{id}/items` `{ text, due_date? }` | 201 item |
| Edit item | `PATCH /api/items/{id}` any of `{ text, done, due_date }` | 200 item |
| Delete item | `DELETE /api/items/{id}` | 204 |
| Save drag and drop | `PUT /api/lists/{id}/items/order` `{ item_ids: [...] }` | 204 |
| Clear completed | `DELETE /api/lists/{id}/items?done=true` | 200 `{ deleted }` |

Things to know:

- **Errors** always look like `{ "error": { "code", "message", "fields"? } }`. On a 400, `fields` maps each bad input name to its message, for example `{ "email": "Email is required." }`. Show each message next to its input.
- **401** means the user is signed out, so send them to `/login`. **404** means the list or item does not exist or is not theirs.
- **Pages:** `/login` and `/signup` are public. Every other page needs a login, and signed-in users who open those two are sent to `/lists`.
- **Order:** items arrive open first, then done, each group in the saved order. Send the id of every item in the list when saving a drag and drop.
- **Due dates** are `YYYY-MM-DD` or `null`. For overdue, compare with the user's own today: `new Date().toLocaleDateString('en-CA')` gives that string in their timezone.
- Confirm before deleting a list. The API deletes the list and all its items at once.

## Database / security

1. Open the Supabase SQL editor and run `supabase/migrations/0001_init.sql`, then `0002_due_dates_and_ordering.sql`, in that order.
2. In Authentication settings, turn off **Confirm email**. With it on, signup returns no session and the new user cannot continue.
3. Row-level security is on for both tables. The API also filters every query by the signed-in user, so each layer backs up the other. Never put the service-role key in this app, because it skips the security rules.
4. `tests/db/migrations.test.ts` runs both migrations on a local in-memory Postgres. Run it again after any change to the SQL.
5. For password reset: in Authentication, open **URL Configuration**. Set **Site URL** to the live address, and add these under **Redirect URLs**: `https://YOUR-LIVE-URL/auth/callback` and `http://localhost:3000/auth/callback`. Supabase's built-in email sender allows only a few emails an hour, which is enough for a demo.

## Integration

- Install: `next react react-dom @supabase/ssr @supabase/supabase-js`, and as dev dependencies `typescript vitest @electric-sql/pglite @types/node @types/react`.
- `tsconfig.json` needs the alias `"@/*": ["./src/*"]`, which `create-next-app --src-dir` sets by default.
- Add the script `"test": "vitest run"`. `npm test` runs the API tests and the database tests.
- This is Next.js 16, where `middleware.ts` is now called `src/proxy.ts`. It is the file that redirects signed-out visitors.

## Deployment

Set these two variables in Vercel, for Production and Preview:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Both come from the Supabase project's API settings. `.env.example` lists them with empty values. Never commit a real `.env` file.

After the first deploy, check on the live URL: sign up, create a list, add an item, tick it, refresh, then log in from a second browser and confirm the same data is there.

## Test account for the judges

Sign up through the live app with a throwaway email, create one list with an open item and a done item, then send ATF the email and password privately.
