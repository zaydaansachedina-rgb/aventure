# Supabase

Database schema, migrations, and seed data for Aventure.

## Layout

- `migrations/` — ordered SQL migrations applied to the database.
- `seed.sql` — local development seed data.
- `config.toml` — local Supabase stack configuration.

## Common commands

Requires the [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
supabase start          # start the local stack (Postgres, Studio, etc.)
supabase db reset       # re-apply all migrations + seed.sql
supabase migration new <name>   # scaffold a new migration
supabase db diff -f <name>      # generate a migration from schema changes
```

The schema mirrors the shared domain types in
`packages/shared/src/types.ts` — keep them in sync.
