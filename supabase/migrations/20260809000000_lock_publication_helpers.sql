-- ============================================================================
-- Close the publication helpers to anon
-- ============================================================================
--
-- venue_is_published and offering_is_published (20260805000000) were created
-- SECURITY DEFINER and left with Postgres's default PUBLIC execute, which on
-- Supabase means anon can call them over /rest/v1/rpc/. The security advisor
-- flagged both.
--
-- The exposure is small -- each takes a uuid and returns a boolean, so it is an
-- oracle for "is this offering published" to someone who already holds an
-- unguessable id -- but it costs two lines to remove and there is no reason for
-- a signed-out visitor to ask the question. The crew read policies are `to
-- authenticated`, so anon never reaches a code path that needs them.
--
-- authenticated must keep EXECUTE. An RLS policy's expression is evaluated as
-- the querying role, so revoking it from authenticated would not tighten
-- anything -- it would make every crew read of published pricing fail with
-- "permission denied for function". venue-pricing.test.mjs asserts the crew read
-- still works after this, which is the only way to know the difference.
--
-- owns_venue carries the same advisor warning and is deliberately left alone: it
-- is referenced by policies on tables anon can reach, and changing it is a
-- separate blast radius from this one.

revoke execute on function public.venue_is_published(uuid) from public, anon;
revoke execute on function public.offering_is_published(uuid) from public, anon;

grant execute on function public.venue_is_published(uuid) to authenticated, service_role;
grant execute on function public.offering_is_published(uuid) to authenticated, service_role;
