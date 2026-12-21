REVOKE ALL ON public.psi_usage_sessions, public.psi_activity_log FROM anon, public;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.psi_usage_sessions, public.psi_activity_log FROM authenticated;
GRANT SELECT ON public.psi_usage_sessions, public.psi_activity_log TO authenticated;