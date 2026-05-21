# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Calen-Share is a group-scheduling web app. A user creates a calendar, shares it via link or QR code, friends join with their own accounts, each marks their busy times, and the app surfaces the windows when a *selected subset* of members are all free within a chosen date range. Filtering the member subset is a first-class feature, not an add-on.

## Stack

- **Next.js 15** with the App Router (React 19, TypeScript, Turbopack dev server)
- **Tailwind CSS v4** — configured via `@import "tailwindcss";` in `app/globals.css` and `@tailwindcss/postcss` in `postcss.config.mjs`. There is intentionally no `tailwind.config.js`; theme tokens belong in CSS via `@theme { ... }`.
- **Supabase** for auth + Postgres + RLS. Use `@supabase/ssr` for the App Router. Do **not** use the deprecated `@supabase/auth-helpers-nextjs`.
- **React Bits** components are available via an MCP server. Prefer pulling animated/interactive components from React Bits over hand-rolling them.

## Commands

```bash
npm install
npm run dev        # Next.js dev server (Turbopack)
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # tsc --noEmit
```

No test runner or linter is wired up yet. If you add one, update this file and `package.json` together.

## Architecture

### Data model (planned)

Migrations will live in `supabase/migrations/` once Supabase is wired up. Four core tables:

- `profiles` — one row per `auth.users.id`; display name, avatar.
- `calendars` — `owner_id`, `title`, `share_token` (random URL-safe string used in the share link), date-range window the calendar covers.
- `calendar_members` — many-to-many between calendars and profiles. Joining via the share link inserts a row here.
- `busy_slots` — `(calendar_id, user_id, start_at, end_at)`. The free-time computation is "all timeslots in [from, to]" minus "union of busy_slots for the selected member subset."

All tables require RLS. The general rule: a user can read/write rows for calendars they own or are a member of. The share-token lookup happens through a SECURITY DEFINER RPC (e.g. `join_calendar_by_token`) so unauthenticated users cannot enumerate calendars by guessing IDs.

### Free-time computation

This is the core algorithm and the product's whole reason to exist:

1. Inputs: calendar ID, time window `[from, to]`, subset of member user IDs.
2. Fetch `busy_slots` for those users inside the window.
3. Per user, merge overlapping intervals.
4. Union all users' busy intervals, then take the complement inside `[from, to]`.
5. Return free windows ranked (longest first, or grouped by day) for the UI.

Prefer doing this server-side — either a Postgres function called via RPC, or a server action that uses the server Supabase client. Never trust client-supplied "free" computations.

### Auth + session flow

Using `@supabase/ssr`:

- `lib/supabase/client.ts` — `createBrowserClient` for client components.
- `lib/supabase/server.ts` — `createServerClient` for server components, route handlers, and server actions; reads/writes cookies via `next/headers`.
- `middleware.ts` — refreshes the Supabase session cookie on each request (the `updateSession` pattern from Supabase docs).

Authenticated app routes will live under `app/(app)/`. The share-join landing page (`/join/[token]` or similar) **must** be reachable while logged out, because the common onboarding flow is "click a friend's share link → sign up → land inside that calendar."

### Sharing

Each calendar has a `share_token`. The share URL embeds that token; QR codes are rendered client-side (e.g. `qrcode.react`). No server-side QR generation.

## Environment

Create `.env.local` (not committed; see `.env.example`):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...   # server-only, never expose to the client
```

## Notes for future Claude

- This is greenfield. Most of the architecture above is **planned**, not built — read the current tree before assuming a file exists.
- Default to server components and server actions for data access. Reach for client components only when interactivity (forms, drag-to-select busy slots, QR rendering) requires it.
- After adding or modifying tables, regenerate types: `npx supabase gen types typescript --linked > lib/database.types.ts`, and consume them through a typed Supabase client.
- The path alias `@/*` resolves to the repo root (see `tsconfig.json`).
