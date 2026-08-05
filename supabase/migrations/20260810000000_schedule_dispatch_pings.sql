-- pglite:skip
-- ============================================================================
-- Run the dispatcher on a schedule, and shut the door pg_net leaves open
-- ============================================================================
--
-- Marked pglite:skip because pg_cron and pg_net are server extensions that the
-- in-process Postgres the test suite runs on does not ship. There is nothing
-- here for a test to assert anyway: no schema, no data, no behaviour a query
-- can observe. It is deployment configuration that happens to be written in
-- SQL, and the only honest verification is the one already done against the
-- live project -- cron.job_run_details showing consecutive successful ticks.
--
-- The matcher and the delivery function both work, and neither runs unless
-- something calls them. This is that something.
--
-- Every minute is not about latency -- the shortest response window is 30
-- minutes. It is about the expiry sweep: a venue's window closing at 14:31
-- should hand the crew to the next venue at 14:31, not at the top of the hour.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ---- pg_net ships wide open --------------------------------------------------
-- net.http_post is created with Postgres's default PUBLIC execute, which makes
-- it a server-side request forgery primitive: any role that can reach it can
-- make this database issue arbitrary HTTP requests from Supabase's network, to
-- internal addresses included.
--
-- It is not reachable today because PostgREST only exposes public and
-- graphql_public, and pg_net's functions live in `net`. That is one config
-- change away from being untrue, and the fix costs three lines. The cron job
-- below runs as postgres, which owns these and keeps EXECUTE regardless.
revoke all on function net.http_post(text, jsonb, jsonb, jsonb, integer) from public, anon, authenticated;
revoke all on function net.http_get(text, jsonb, jsonb, integer) from public, anon, authenticated;

-- ---- The schedule -------------------------------------------------------------
-- The shared secret is read from Vault at call time rather than written into the
-- job definition. cron.job is readable by anyone who can read the catalog, and a
-- secret pasted into a schedule is a secret published to every future reader of
-- this database. It also keeps it out of this file, and therefore out of git.
--
-- unschedule first so re-running this migration replaces the job instead of
-- failing on a duplicate name.
select cron.unschedule('dispatch-pings')
 where exists (select 1 from cron.job where jobname = 'dispatch-pings');

select cron.schedule(
  'dispatch-pings',
  '* * * * *',
  $job$
  select net.http_post(
    url := 'https://fekzpwzyheonjvzlhdoz.supabase.co/functions/v1/dispatch-pings',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret
                          from vault.decrypted_secrets
                         where name = 'dispatch_pings_cron_secret')
    ),
    -- Longer than a single Resend round trip, shorter than the minute between
    -- runs, so a wedged call cannot pile up behind itself.
    timeout_milliseconds := 25000
  );
  $job$
);
