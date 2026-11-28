
-- Vínculo mentor ↔ participante (participante autoriza)
CREATE TABLE public.psi_mentor_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL,
  participant_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','ativo','recusado','encerrado')),
  compartilha_diario boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (mentor_id, participant_id)
);
GRANT SELECT, UPDATE, DELETE ON public.psi_mentor_links TO authenticated;
GRANT ALL ON public.psi_mentor_links TO service_role;
ALTER TABLE public.psi_mentor_links ENABLE ROW LEVEL SECURITY;
CREATE INDEX psi_mentor_links_participant_idx ON public.psi_mentor_links (participant_id);
CREATE POLICY "Mentor and participant view link" ON public.psi_mentor_links FOR SELECT TO authenticated
USING ((select auth.uid()) IN (mentor_id, participant_id));
CREATE POLICY "Participant answers link" ON public.psi_mentor_links FOR UPDATE TO authenticated
USING ((select auth.uid()) = participant_id) WITH CHECK ((select auth.uid()) = participant_id);
CREATE POLICY "Mentor or participant ends link" ON public.psi_mentor_links FOR DELETE TO authenticated
USING ((select auth.uid()) IN (mentor_id, participant_id));
CREATE TRIGGER psi_mentor_links_updated BEFORE UPDATE ON public.psi_mentor_links FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.mentor_participant_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT participant_id FROM public.psi_mentor_links
  WHERE mentor_id = auth.uid() AND status = 'ativo' AND public.has_role(auth.uid(), 'mentor')
$$;
CREATE OR REPLACE FUNCTION public.mentor_diary_participant_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT participant_id FROM public.psi_mentor_links
  WHERE mentor_id = auth.uid() AND status = 'ativo' AND compartilha_diario AND public.has_role(auth.uid(), 'mentor')
$$;
REVOKE EXECUTE ON FUNCTION public.mentor_participant_ids() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.mentor_diary_participant_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mentor_participant_ids() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mentor_diary_participant_ids() TO authenticated, service_role;

-- Convite por e-mail (só mentores)
CREATE OR REPLACE FUNCTION public.mentor_invite(_email text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'mentor') THEN RAISE EXCEPTION 'not_mentor'; END IF;
  SELECT user_id INTO pid FROM public.profiles WHERE lower(email) = lower(trim(_email)) LIMIT 1;
  IF pid IS NULL THEN RETURN 'nao_encontrado'; END IF;
  IF pid = auth.uid() THEN RETURN 'proprio'; END IF;
  INSERT INTO public.psi_mentor_links (mentor_id, participant_id) VALUES (auth.uid(), pid)
  ON CONFLICT (mentor_id, participant_id) DO UPDATE SET status = CASE WHEN psi_mentor_links.status = 'ativo' THEN 'ativo' ELSE 'pendente' END;
  RETURN 'ok';
END $$;
REVOKE EXECUTE ON FUNCTION public.mentor_invite(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mentor_invite(text) TO authenticated;

-- Nome do mentor visível ao participante convidado
CREATE OR REPLACE FUNCTION public.my_mentor_links()
RETURNS TABLE (id uuid, mentor_name text, status text, compartilha_diario boolean, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT l.id, coalesce(p.display_name, 'Mentor'), l.status, l.compartilha_diario, l.created_at
  FROM public.psi_mentor_links l LEFT JOIN public.profiles p ON p.user_id = l.mentor_id
  WHERE l.participant_id = auth.uid() AND l.status IN ('pendente','ativo')
$$;
REVOKE EXECUTE ON FUNCTION public.my_mentor_links() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_mentor_links() TO authenticated;

-- Leitura do mentor nos dados do participante vinculado
DROP POLICY "Owners and admins can view profiles" ON public.profiles;
CREATE POLICY "Owners admins and mentors view profiles" ON public.profiles FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_participant_ids()));

DROP POLICY "Owners and admins view maps" ON public.psi_maps;
CREATE POLICY "Owners admins and mentors view maps" ON public.psi_maps FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_participant_ids()));

DROP POLICY "Users view own psi projects" ON public.psi_projects;
CREATE POLICY "Owners admins and mentors view projects" ON public.psi_projects FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_participant_ids()));

DROP POLICY "Owners and admins view actions" ON public.psi_project_actions;
CREATE POLICY "Owners admins and mentors view actions" ON public.psi_project_actions FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_participant_ids()));

DROP POLICY "Owners and mentors insert actions" ON public.psi_project_actions;
CREATE POLICY "Owners and mentors insert actions" ON public.psi_project_actions FOR INSERT TO authenticated
WITH CHECK (
  ((select auth.uid()) = user_id AND project_id IN (SELECT id FROM public.psi_projects WHERE user_id = (select auth.uid())))
  OR (((select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_participant_ids()))
      AND project_id IN (SELECT id FROM public.psi_projects p WHERE p.user_id = psi_project_actions.user_id))
);
DROP POLICY "Owners update actions" ON public.psi_project_actions;
CREATE POLICY "Owners and creating mentors update actions" ON public.psi_project_actions FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id OR ((select auth.uid()) = created_by AND user_id IN (select public.mentor_participant_ids())))
WITH CHECK ((select auth.uid()) = user_id OR ((select auth.uid()) = created_by AND user_id IN (select public.mentor_participant_ids())));

ALTER TABLE public.psi_project_actions ADD COLUMN IF NOT EXISTS orientacao text, ADD COLUMN IF NOT EXISTS resultado_esperado text;

DROP POLICY "Owners and admins view indicators" ON public.psi_indicators;
CREATE POLICY "Owners admins and mentors view indicators" ON public.psi_indicators FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_participant_ids()));

DROP POLICY "Owners and admins view records" ON public.psi_indicator_records;
CREATE POLICY "Owners admins and mentors view records" ON public.psi_indicator_records FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_participant_ids()));

DROP POLICY "Owners and admins view journal" ON public.psi_journal_entries;
CREATE POLICY "Owners admins and authorized mentors view journal" ON public.psi_journal_entries FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_diary_participant_ids()));

DROP POLICY "Owners and admins view feedback" ON public.psi_pattern_feedback;
CREATE POLICY "Owners admins and authorized mentors view feedback" ON public.psi_pattern_feedback FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')) OR user_id IN (select public.mentor_diary_participant_ids()));

-- Sessões (compartilhadas com o participante)
CREATE TABLE public.psi_mentor_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL DEFAULT auth.uid(),
  participant_id uuid NOT NULL,
  data date NOT NULL DEFAULT current_date,
  tema text NOT NULL DEFAULT '',
  objetivo text, situacao text, insights text, bloqueios text, decisoes text, intervencoes text,
  acoes_combinadas text, prazos text,
  proxima_sessao timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.psi_mentor_sessions TO authenticated;
GRANT ALL ON public.psi_mentor_sessions TO service_role;
ALTER TABLE public.psi_mentor_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX psi_mentor_sessions_mentor_idx ON public.psi_mentor_sessions (mentor_id, data DESC);
CREATE INDEX psi_mentor_sessions_participant_idx ON public.psi_mentor_sessions (participant_id, data DESC);
CREATE POLICY "Mentor and participant view sessions" ON public.psi_mentor_sessions FOR SELECT TO authenticated
USING ((select auth.uid()) = participant_id OR ((select auth.uid()) = mentor_id AND participant_id IN (select public.mentor_participant_ids())));
CREATE POLICY "Mentor creates sessions" ON public.psi_mentor_sessions FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = mentor_id AND participant_id IN (select public.mentor_participant_ids()));
CREATE POLICY "Mentor edits sessions" ON public.psi_mentor_sessions FOR UPDATE TO authenticated
USING ((select auth.uid()) = mentor_id AND participant_id IN (select public.mentor_participant_ids()))
WITH CHECK ((select auth.uid()) = mentor_id AND participant_id IN (select public.mentor_participant_ids()));
CREATE POLICY "Mentor deletes sessions" ON public.psi_mentor_sessions FOR DELETE TO authenticated
USING ((select auth.uid()) = mentor_id);
CREATE TRIGGER psi_mentor_sessions_updated BEFORE UPDATE ON public.psi_mentor_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Notas privadas do mentor (nunca visíveis ao participante)
CREATE TABLE public.psi_mentor_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL DEFAULT auth.uid(),
  participant_id uuid NOT NULL,
  texto text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.psi_mentor_notes TO authenticated;
GRANT ALL ON public.psi_mentor_notes TO service_role;
ALTER TABLE public.psi_mentor_notes ENABLE ROW LEVEL SECURITY;
CREATE INDEX psi_mentor_notes_idx ON public.psi_mentor_notes (mentor_id, participant_id, created_at DESC);
CREATE POLICY "Mentor views own notes" ON public.psi_mentor_notes FOR SELECT TO authenticated USING ((select auth.uid()) = mentor_id);
CREATE POLICY "Mentor writes own notes" ON public.psi_mentor_notes FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = mentor_id AND participant_id IN (select public.mentor_participant_ids()));
CREATE POLICY "Mentor deletes own notes" ON public.psi_mentor_notes FOR DELETE TO authenticated USING ((select auth.uid()) = mentor_id);
