DROP POLICY "Conteudos viewable by authenticated users" ON public.conteudos;
CREATE POLICY "Owners and admins view conteudos" ON public.conteudos FOR SELECT TO authenticated
  USING (((SELECT auth.uid()) = user_id) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));