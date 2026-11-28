CREATE TABLE public.psi_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  current_index integer NOT NULL DEFAULT 0,
  story jsonb NOT NULL DEFAULT '{}'::jsonb,
  feedback jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.psi_maps TO authenticated;
GRANT ALL ON public.psi_maps TO service_role;
ALTER TABLE public.psi_maps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins view maps" ON public.psi_maps FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Owners insert map" ON public.psi_maps FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update map" ON public.psi_maps FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE TRIGGER update_psi_maps_updated_at BEFORE UPDATE ON public.psi_maps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();