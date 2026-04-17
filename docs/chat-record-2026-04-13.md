# Chat Record - 2026-04-13

This note captures the key decisions, fixes, and feature work completed during the current Codex chat for `ChatGPT_LunarTides`.

## Setup and Supabase

- Confirmed `.env.local` must live at the project root and be named exactly `.env.local`.
- Diagnosed the initial Supabase connection failure as an incorrect project URL.
- Confirmed the Supabase URL should use the project ID / project ref:
  - `https://<project-id>.supabase.co`
- Confirmed the app does not need to be deployed to connect to Supabase locally.
- Confirmed current app tables are:
  - `public."LunarTidesSim"`
  - `public."Colours"`
- Confirmed legacy table `public."ChatGPT_LunarTides"` is no longer used by the current app.
- Updated the repo so future setups do not recreate the legacy `ChatGPT_LunarTides` table.

## Layout and UI changes

- Split the app into two modes:
  - `Display Mode`
  - `CRUD mode`
- Added a top-right mode toggle.
- Simplified the display layout so the canvas is the main focus.
- Moved explanatory/status content into an `About` popup.
- Added an `About` button beside the mode button in Display Mode.
- Added a `Dismiss` button to close the popup and return to Display Mode.
- Moved the four status boxes from the main display into the `About` popup.
- Reworked CRUD mode so the object editor is the main workspace and the summary/preview sit to the side.
- Added a compact WordPress-friendly display layout pass:
  - removed the separate title box from Display Mode
  - folded `CRUD mode` and `About` into the Master Controls bar
  - reduced Master Controls text size
  - arranged the controls horizontally
  - positioned Master Controls directly above the diagram for embed use
- Tuned the Display Mode layout so the canvas stands more cleanly on its own without extra header chrome.

## Canvas and master rotation

- Confirmed `MasterRotation` is treated as degrees, not unit rotations.
- Updated the allowed `MasterRotation` range to `0` through `28 * 360 = 10080`.
- Confirmed the intended meaning:
  - `360` = 1 day
  - `3600` = 10 days
- Updated labels and controls so the DateTime / rotation panel reflects degrees.
- Reversed the direction of rotation so increasing `MasterRotation` rotates objects the opposite way from the previous implementation.

## Tidal bulges

- Confirmed `SunBulge` and `MoonBulge` stay fixed in size from their own `Dim1` and `Dim2`.
- Added a clarifying comment in the renderer near `CombinedBulge`.
- Changed `CombinedBulge` so its dimensions are derived rather than taken statically from the row values.
- Reworked the `CombinedBulge` calculation to use the cosine-superposition approach described in `CLAUDE.md`.
- Confirmed the aggregate uses the solar and lunar bulges as rotating ellipses whose relative orientation changes with `MasterRotation`.

## Moon rendering and phase

- Changed the Moon rendering to include a dark semicircle overlay representing the non-illuminated half.
- Corrected the illumination orientation when the white/grey sides were reversed.
- Added a live `MoonPhasePanel`.
- The phase panel shows:
  - a moon disc with changing meniscus
  - the phase name
  - the Moon angle relative to the Sun
- The phase and illumination logic were based on the method in `CLAUDE.md`.

## Data merging and seed behavior

- Determined that the app briefly shows local defaults and then hydrates from Supabase, which explained why new rows appeared briefly and then disappeared.
- Confirmed the live Supabase data was missing `MoonPhasePanel`, causing it to vanish after hydration.
- Added safe SQL patches to insert missing rows without overwriting the user’s tuned scene.
- Merged the user’s current Supabase scene into the repo defaults and active seed migration so future `Seed defaults` operations preserve the tuned values.

## Text and editing behavior

- Added multiline rectangle text support by treating literal `\\n` in `ExtraText` as line breaks in the renderer.
- Fixed negative number entry in CRUD numeric fields so values like negative `X` and `Y` can be typed naturally.

## Drag interaction

- Added direct dragging of the `Sun` and `Moon` in the diagram.
- Dragging either object updates `MasterRotation`.
- The solved rotation is based on the dragged object’s own `RotationRate`.
- Added nearest-wrap logic so dragging stays close to the current master rotation rather than jumping across equivalent cycles.
- Moved the drag instruction into the Master Controls area rather than the display canvas panel.

## Derived axis line

- Added `CBulgeMaxisLine` as a new derived display line.
- `CBulgeMaxisLine` is centered on Earth.
- Its angle follows the live `CombinedBulge` major axis.
- Its initial schema row uses:
  - `Shape = Line`
  - `Dim1 = 400`
  - `Colour = Blue`
- Added supporting renderer logic and seed data so future setups include the row.

## Deployment and embedding

- Prepared the app for Vercel deployment as a standalone Next.js app.
- Confirmed the secure deployment model is:
  - host the Next.js app separately
  - keep the Supabase service-role key on the server
  - embed the deployed app into WordPress with an `iframe`
- Deployed the project to Vercel.
- Added environment variables in Vercel:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
- Confirmed the deployed app can be embedded in WordPress.
- Confirmed the current live embed target is:
  - `https://chat-gpt-lunar-tides-qvwj.vercel.app/`

## Verification completed during the chat

- Repeatedly ran:
  - `npm test`
  - `npm run build`
- Final state at the time of this note:
  - tests passing
  - production build passing

## Key files touched during the chat

- `components/object-dashboard.tsx`
- `components/tide-diagram.tsx`
- `lib/renderer.ts`
- `lib/default-objects.ts`
- `lib/moon-phase.ts`
- `supabase/migrations/20260411143000_create_lunartidessim_schema.sql`
- `README.md`
- `tests/renderer.test.ts`
- `tests/tide-diagram.test.tsx`
- `tests/moon-phase.test.ts`
- `tests/object-dashboard.test.tsx`
- `app/globals.css`

## Notes

- Supabase server keys were pasted into chat during setup troubleshooting and should be rotated if that has not already been done.
- The live scene is data-driven from Supabase, so database rows can override local seed defaults after the page loads.
- The project is now connected to GitHub and deployed through Vercel.
- The current WordPress integration path is iframe embedding rather than script injection.
