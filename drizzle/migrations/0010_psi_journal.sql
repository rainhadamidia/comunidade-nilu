CREATE TABLE public.psi_journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  dia date NOT NULL DEFAULT current_date,
  modo text NOT NULL DEFAULT 'rapido' CHECK (modo IN ('rapido','completo')),
  respostas jsonb NOT NULL DEFAULT '{}'::jsonb,
  comportamentos text[] NOT NULL DEFAULT '{}',
  project_id uuid REFERENCES public.psi_projects(id) ON DELETE SET NULL,
  action_id uuid REFERENCES public.psi_project_actions(id) ON DELETE SET NULL,
  meta text, indicador text, competencia text, bloqueio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, dia)
);
CREATE INDEX psi_journal_project_idx ON public.psi_journal_entries (project_id);
CREATE INDEX psi_journal_action_idx ON public.psi_journal_entries (action_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_journal_entries TO authenticated;
GRANT ALL ON public.psi_journal_entries TO service_role;
ALTER TABLE public.psi_journal_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins view journal" ON public.psi_journal_entries FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Owners insert journal" ON public.psi_journal_entries FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update journal" ON public.psi_journal_entries FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete journal" ON public.psi_journal_entries FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
CREATE TRIGGER psi_journal_updated BEFORE UPDATE ON public.psi_journal_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.psi_pattern_feedback (
  user_id uuid NOT NULL,
  pattern_id text NOT NULL,
  resposta text NOT NULL CHECK (resposta IN ('faz_sentido','nao_concordo')),
  comentario text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, pattern_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_pattern_feedback TO authenticated;
GRANT ALL ON public.psi_pattern_feedback TO service_role;
ALTER TABLE public.psi_pattern_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins view feedback" ON public.psi_pattern_feedback FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Owners insert feedback" ON public.psi_pattern_feedback FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update feedback" ON public.psi_pattern_feedback FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);