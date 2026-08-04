# Shared Game Library

A small, link-accessible game library for friends. It uses Next.js, TypeScript, Tailwind CSS, shadcn/ui-style components, Supabase Postgres, the Supabase JavaScript client, Zod, and React Hook Form.

## Features

- View and search all games
- Add a game with only its name and complete the details later
- Add, edit, view, and delete games
- Browser-local spinning wheel with a selectable game list
- Dynamic download sections and multiple links per section
- Preset or custom section names
- Active/inactive friend management
- Browser-only current-friend selection with `localStorage`
- Played status for each active friend
- Atomic nested game create/update operations in Postgres
- Responsive cards, forms, accordions, dialogs, checkboxes, and toasts

## Important security model

This project intentionally has **no authentication or authorization**. The Supabase anonymous key is used in the browser, and the SQL schema gives the `anon` role read/write access to all application tables. Anyone who can access the deployed site—or obtain its public Supabase URL and anonymous key—can modify or delete the data.

Use this only for a small trusted group. It is not suitable for private, sensitive, or public production data.

## 1. Create the Supabase database

1. Create a Supabase project.
2. Open **SQL Editor**.
3. Run the complete contents of [`supabase/schema.sql`](supabase/schema.sql).
4. In **Project Settings → API**, copy the project URL and anonymous key.

The schema creates:

- `friends`
- `games`
- `download_sections`
- `download_links`
- `game_plays`
- Cascading foreign keys
- Automatic `updated_at` triggers
- Automatic game/friend played-status seeding
- Atomic RPC functions for nested game saves
- Public RLS policies for the anonymous client

## 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Then fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

## 3. Run locally

Use Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Before adding or editing games, add at least one friend and select the current friend.

## 4. Google Drive download links

The application stores URLs only; files remain in Google Drive. Configure each Google Drive file or folder with sharing that your friends can access, then paste that share URL into a download link.

The application does not proxy, upload, or secure Google Drive files.

## 5. Deploy to Vercel

1. Push the project to a Git repository.
2. Import it into Vercel.
3. Add both environment variables in **Project Settings → Environment Variables**.
4. Deploy.

No server-side secret is required because the requested architecture uses only the public Supabase anonymous key.

## Routes

- `/` — main game list
- `/games/new` — add game
- `/games/[id]` — game details
- `/games/[id]/edit` — edit game
- `/friends` — friend management
- `/select-friend` — select current friend
- `/wheel` — choose games and spin for a random winner

## Validation and data behavior

- Game and friend forms are validated with Zod. Only the game name is required for a game entry.
- Every download section requires at least one valid URL.
- Creating a friend seeds a false played row for every existing game.
- Creating a game seeds a false played row for every existing friend.
- Deleting a game cascades to sections, links, and played rows.
- Editing a game replaces its nested sections and links in one database transaction.
- Only active friends appear in selectors and played checklists.

## Game wheel behavior

- The wheel reads games from the existing `games` table; no additional database table is required.
- The selected game IDs are stored in the current browser under `shared-game-library:wheel:selected-game-ids`.
- At least two selected games are required to spin.
- Every selected game receives one equal-size wheel segment and therefore an equal selection probability.
- A selected winner can stay on the wheel, be removed, or be opened on its game details page.
