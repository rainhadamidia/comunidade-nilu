ALTER TABLE public.psi_projects
  ADD COLUMN details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN planning jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN deadline date;

CREATE TABLE public.psi_project_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.psi_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  nome text NOT NULL,
  descricao text,
  responsavel text,
  prazo date,
  prioridade public.psi_prioridade NOT NULL DEFAULT 'media',
  gut_score integer,
  competencia text,
  indicador text,
  feita boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_project_actions TO authenticated;
GRANT ALL ON public.psi_project_actions TO service_role;
ALTER TABLE public.psi_project_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins view actions" ON public.psi_project_actions FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Owners insert actions" ON public.psi_project_actions FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND project_id IN (SELECT id FROM public.psi_projects WHERE user_id = (select auth.uid())));
CREATE POLICY "Owners update actions" ON public.psi_project_actions FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete actions" ON public.psi_project_actions FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);
CREATE INDEX idx_psi_project_actions_project ON public.psi_project_actions(project_id, prazo);
CREATE INDEX idx_psi_project_actions_user ON public.psi_project_actions(user_id);
CREATE TRIGGER update_psi_project_actions_updated_at BEFORE UPDATE ON public.psi_project_actions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();