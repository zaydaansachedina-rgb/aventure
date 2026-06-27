-- ============================================================================
-- Aventure venue app — shared helpers
-- Generic trigger + ownership helpers used by every later migration.
-- ============================================================================

-- gen_random_uuid() — built into Postgres 13+, but create pgcrypto explicitly
-- so a fresh DB (and non-Supabase Postgres) always has it. This is the first
-- migration, so every later default uuid relies on it.
create extension if not exists "pgcrypto";

-- Touch updated_at on any row that carries it.
-- (owns_venue() lives in the venues migration, since a LANGUAGE sql body is
--  validated at creation time and needs the venues table to exist first.)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
