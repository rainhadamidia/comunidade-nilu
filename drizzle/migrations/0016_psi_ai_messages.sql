
CREATE TABLE public.psi_ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  modo text NOT NULL CHECK (modo IN ('participante','mentor')),
  participant_id uuid,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.psi_ai_messages TO authenticated;
GRANT ALL ON public.psi_ai_messages TO service_role;
ALTER TABLE public.psi_ai_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX psi_ai_messages_idx ON public.psi_ai_messages (user_id, modo, participant_id, created_at);
CREATE POLICY "Owners view own ai messages" ON public.psi_ai_messages FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners clear own ai messages" ON public.psi_ai_messages FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
