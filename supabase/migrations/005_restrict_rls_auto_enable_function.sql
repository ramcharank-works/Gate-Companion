-- Restrict the event-trigger helper so it cannot be called through the public PostgREST API.
-- The event trigger itself remains installed and continues enabling RLS on newly created public tables.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated;
