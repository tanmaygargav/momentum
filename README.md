# momentum.

An open source, visual fitness journal for exploring a personal sporting journey.

The current build is a self-contained UX prototype with illustrative data. It is designed to become a Vercel-hosted dashboard backed by a durable activity archive, with optional Strava sync and file imports.

## Run locally

No dependencies are required for the prototype. Serve the repository with any static server, or open [`prototype/index.html`](prototype/index.html) directly.

```bash
python3 -m http.server 4173 --directory prototype
```

Then open `http://127.0.0.1:4173`.

## Prototype capabilities

- Journey, Progress, and Challenges views
- Day, week, month, all-time, and sport filters
- Activity detail comparisons, routes, heart-rate zones, and splits
- Activity mix donut, weekly activity bars, and stacked zone charts
- Appearance presets and custom colours
- Admin demos for visibility, goals, imports, and visitor preview

All records shown at this stage are sample data. No Strava account, credentials, database, or production authentication is connected.

## Planned product foundation

1. Replace sample records with a normalized activity model and import pipeline.
2. Add durable storage plus an export/restore path.
3. Add authenticated admin access and server-enforced public visibility.
4. Add a permitted Strava connection and refresh flow.
5. Preserve file imports as a recovery path when connected access is unavailable.

The first import slice is now available in `src/domain/csv-import.js`. It accepts the standard Strava bulk export columns, maps common Strava sport names, supports quoted fields with embedded line breaks, reports bad rows without aborting the whole file, enforces a 10 MB input limit, and merges by `source:sourceActivityId`. Local exports such as `activities.csv` are ignored by Git automatically.

The prototype now includes a session-only admin sign-in and an authenticated CSV import request. The browser uses the publishable Supabase key and RLS; the service-role key is not used in client code.

