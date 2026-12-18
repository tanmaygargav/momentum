# Supabase setup

The migration in `migrations/001_initial_schema.sql` creates the first durable data model and enables row-level security on every exposed table.

To apply it after creating a Supabase project:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Do not commit the project ref as a secret, database password, service-role key, or `.env.local` file. The browser may use only the Supabase URL and publishable/anon key; service-role credentials belong only in server-side Vercel environment variables.

The public activity table intentionally excludes heart-rate values, route geometry, and raw file paths. Those live in `activity_private_data` and are owner-readable only until we add an explicit, server-enforced public route/health projection.

