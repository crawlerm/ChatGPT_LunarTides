# ChatGPT_LunarTides

ChatGPT_LunarTides is a Next.js app for managing tidal diagram objects stored in Supabase using the generalized `LunarTidesSim` schema and `Colours` lookup table.

## What it includes

- Next.js App Router project ready for GitHub and Vercel deployment
- Supabase-backed CRUD API routes for tidal objects
- SQL migration for the generalized `LunarTidesSim` and `Colours` tables
- TypeScript schema contracts for the generalized renderer model
- Renderer specification describing anchor resolution, visibility, and primitive generation
- Live diagram preview with Earth, Sun, Moon, bulges, and InfoPanel
- Vitest coverage for API routes and the object dashboard UI

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file and add your Supabase values:

   ```bash
   cp .env.example .env.local
   ```

3. Apply the generalized schema migration in your Supabase project SQL editor or with the Supabase CLI:

   [supabase/migrations/20260411143000_create_lunartidessim_schema.sql](/Users/robertcrawley/Library/CloudStorage/OneDrive-Personal/Projects/ChatGPT_LunarTides/supabase/migrations/20260411143000_create_lunartidessim_schema.sql)

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`: your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: service role key used by the server-side CRUD routes

## Scripts

- `npm run dev`: start the local Next.js app
- `npm run build`: build the production bundle
- `npm run start`: run the production server
- `npm run test`: run the Vitest suite

## Notes

- The generalized schema uses the current field names from `LunarTidesSim`, including `Name`, `Anchor`, `InitialRotation`, `RotationRate`, `Colour`, `FillStyle`, and `StrokeStyle`.
- The default seed rows are `Earth`, `Sun`, `Moon`, `InfoPanel`, `SunBulge`, `MoonBulge`, and `CombinedBulge`.
- The legacy `ChatGPT_LunarTides` table is no longer part of the active setup and can be removed from existing Supabase projects.
- The generalized schema contracts live in [lib/lunartides-schema.ts](/Users/robertcrawley/Library/CloudStorage/OneDrive-Personal/Projects/ChatGPT_LunarTides/lib/lunartides-schema.ts).
- The renderer contract lives in [docs/lunartides-renderer-spec.md](/Users/robertcrawley/Library/CloudStorage/OneDrive-Personal/Projects/ChatGPT_LunarTides/docs/lunartides-renderer-spec.md).
- Deploy by pushing this repo to GitHub, importing it into Vercel, and adding the two Supabase environment variables in the Vercel project settings.
