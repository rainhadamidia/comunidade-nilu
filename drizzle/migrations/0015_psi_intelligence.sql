
CREATE TABLE public.psi_signal_feedback (
  user_id uuid NOT NULL,
  signal_id text NOT NULL,
  resposta text NOT NULL CHECK (resposta IN ('reconheco','discordo','ignorado')),
  explicacao text,
  reflexao text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, signal_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_signal_feedback TO authenticated;
GRANT ALL ON public.psi_signal_feedback TO service_role;
ALTER TABLE public.psi_signal_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and mentors view signal feedback" ON public.psi_signal_feedback FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR user_id IN (select public.mentor_participant_ids()));
CREATE POLICY "Owners insert signal feedback" ON public.psi_signal_feedback FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update signal feedback" ON public.psi_signal_feedback FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete signal feedback" ON public.psi_signal_feedback FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Base de conhecimento Iluminnare: só conteúdo aprovado chega à IA
CREATE TABLE public.psi_knowledge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  conteudo text NOT NULL,
  tipo text NOT NULL DEFAULT 'orientacao' CHECK (tipo IN ('metodo','protocolo','orientacao','conteudo')),
  tags text[] NOT NULL DEFAULT '{}',
  aprovado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_knowledge TO authenticated;
GRANT ALL ON public.psi_knowledge TO service_role;
ALTER TABLE public.psi_knowledge ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read approved knowledge" ON public.psi_knowledge FOR SELECT TO authenticated
USING (aprovado OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins insert knowledge" ON public.psi_knowledge FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update knowledge" ON public.psi_knowledge FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete knowledge" ON public.psi_knowledge FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE TRIGGER psi_knowledge_updated BEFORE UPDATE ON public.psi_knowledge FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Registro técnico das chamadas de IA: sem conteúdo das conversas
CREATE TABLE public.psi_ai_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  modo text NOT NULL,
  modelo text NOT NULL,
  status text NOT NULL,
  duracao_ms integer,
  request_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.psi_ai_logs TO authenticated;
GRANT ALL ON public.psi_ai_logs TO service_role;
ALTER TABLE public.psi_ai_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX psi_ai_logs_created_idx ON public.psi_ai_logs (created_at DESC);
CREATE POLICY "Admins view ai logs" ON public.psi_ai_logs FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
