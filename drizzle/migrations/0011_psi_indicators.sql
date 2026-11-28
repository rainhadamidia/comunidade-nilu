CREATE TABLE public.psi_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid REFERENCES public.psi_projects(id) ON DELETE SET NULL,
  nome text NOT NULL,
  descricao text,
  mede text,
  unidade text NOT NULL DEFAULT '',
  meta numeric NOT NULL,
  valor_inicial numeric NOT NULL DEFAULT 0,
  frequencia text NOT NULL DEFAULT 'semanal' CHECK (frequencia IN ('diaria','semanal','mensal')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX psi_indicators_user_idx ON public.psi_indicators (user_id, created_at);
CREATE INDEX psi_indicators_project_idx ON public.psi_indicators (project_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_indicators TO authenticated;
GRANT ALL ON public.psi_indicators TO service_role;
ALTER TABLE public.psi_indicators ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins view indicators" ON public.psi_indicators FOR SELECT TO authenticated USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Owners insert indicators" ON public.psi_indicators FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update indicators" ON public.psi_indicators FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete indicators" ON public.psi_indicators FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
CREATE TRIGGER psi_indicators_updated BEFORE UPDATE ON public.psi_indicators FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.psi_indicator_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  indicator_id uuid NOT NULL REFERENCES public.psi_indicators(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  valor numeric NOT NULL,
  data date NOT NULL DEFAULT current_date,
  nota text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX psi_indicator_records_ind_idx ON public.psi_indicator_records (indicator_id, data);
CREATE INDEX psi_indicator_records_user_idx ON public.psi_indicator_records (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_indicator_records TO authenticated;
GRANT ALL ON public.psi_indicator_records TO service_role;
ALTER TABLE public.psi_indicator_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins view records" ON public.psi_indicator_records FOR SELECT TO authenticated USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Owners insert records" ON public.psi_indicator_records FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id AND indicator_id IN (SELECT id FROM public.psi_indicators WHERE user_id = (select auth.uid())));
CREATE POLICY "Owners delete records" ON public.psi_indicator_records FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);