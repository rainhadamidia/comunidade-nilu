ALTER TABLE public.psi_activity_log ADD COLUMN project_id uuid, ADD COLUMN item text;
CREATE INDEX psi_activity_log_project_idx ON public.psi_activity_log (project_id) WHERE project_id IS NOT NULL;

-- Grava um evento; com _throttle, ignora repetições do mesmo evento no intervalo (salvamento automático).
CREATE FUNCTION public.psi_log_event(_user uuid, _tipo text, _desc text, _ref uuid, _project uuid, _item text, _throttle interval DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user IS NULL OR _tipo IS NULL THEN RETURN; END IF;
  IF _throttle IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.psi_activity_log l
    WHERE l.user_id = _user AND l.tipo = _tipo AND l.ref_id IS NOT DISTINCT FROM _ref
      AND l.item IS NOT DISTINCT FROM _item AND l.created_at > now() - _throttle
  ) THEN RETURN; END IF;
  INSERT INTO public.psi_activity_log (user_id, tipo, descricao, ref_id, project_id, item)
  VALUES (_user, _tipo, COALESCE(_desc, ''), _ref, _project, _item);
END $$;
REVOKE EXECUTE ON FUNCTION public.psi_log_event(uuid, text, text, uuid, uuid, text, interval) FROM public, anon, authenticated;

CREATE FUNCTION public.psi_status_label(_s text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _s WHEN 'nao_iniciada' THEN 'Não iniciada' WHEN 'em_andamento' THEN 'Em andamento' WHEN 'concluida' THEN 'Concluída'
    WHEN 'parcial' THEN 'Parcial' WHEN 'nao_realizada' THEN 'Não realizada' WHEN 'bloqueada' THEN 'Bloqueada'
    WHEN 'active' THEN 'Ativo' WHEN 'completed' THEN 'Concluído' WHEN 'abandoned' THEN 'Encerrado' ELSE _s END
$$;
REVOKE EXECUTE ON FUNCTION public.psi_status_label(text) FROM public, anon, authenticated;

-- Histórico de atividades: nunca impede a gravação original.
CREATE OR REPLACE FUNCTION public.psi_log_activity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m jsonb; _logged boolean := false; _nome text; _proj uuid; _un text; _who text := ''; _done boolean; _was boolean; _old_marcos jsonb; _old_len int;
BEGIN
  BEGIN
    IF TG_TABLE_NAME = 'psi_project_actions' THEN
      IF TG_OP = 'DELETE' THEN
        PERFORM public.psi_log_event(OLD.user_id, 'tarefa_excluida', OLD.nome, OLD.id, OLD.project_id, OLD.nome);
      ELSE
        IF auth.uid() IS NOT NULL AND auth.uid() <> NEW.user_id THEN _who := ' (pelo mentor)'; END IF;
        IF TG_OP = 'INSERT' THEN
          PERFORM public.psi_log_event(NEW.user_id, 'tarefa_criada', NEW.nome || _who, NEW.id, NEW.project_id, NEW.nome);
        ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
          PERFORM public.psi_log_event(NEW.user_id, (CASE WHEN NEW.status = 'concluida' THEN 'tarefa_concluida' ELSE 'tarefa_atualizada' END),
            NEW.nome || ' → ' || public.psi_status_label(NEW.status) || _who, NEW.id, NEW.project_id, NEW.nome);
        ELSIF (to_jsonb(NEW) - 'updated_at' - 'status_changed_at' - 'feita') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at' - 'status_changed_at' - 'feita') THEN
          PERFORM public.psi_log_event(NEW.user_id, 'tarefa_editada', NEW.nome || _who, NEW.id, NEW.project_id, NEW.nome, interval '5 minutes');
        END IF;
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_projects' THEN
      IF TG_OP = 'INSERT' THEN
        PERFORM public.psi_log_event(NEW.user_id, 'projeto_criado', NEW.nome, NEW.id, NEW.id, NEW.nome);
      ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.status IS DISTINCT FROM OLD.status THEN
          PERFORM public.psi_log_event(NEW.user_id, 'projeto_status', NEW.nome || ' → ' || public.psi_status_label(NEW.status::text), NEW.id, NEW.id, NEW.nome);
          _logged := true;
        END IF;
        IF jsonb_typeof(NEW.planning->'marcos') = 'array' AND (NEW.planning->'marcos') IS DISTINCT FROM (OLD.planning->'marcos') THEN
          _old_marcos := '[]'::jsonb;
          IF jsonb_typeof(OLD.planning->'marcos') = 'array' THEN _old_marcos := OLD.planning->'marcos'; END IF;
          FOR m IN SELECT e FROM jsonb_array_elements(NEW.planning->'marcos') e LOOP
            _done := COALESCE((m->>'feito')::boolean, false);
            SELECT COALESCE((o->>'feito')::boolean, false) INTO _was FROM jsonb_array_elements(_old_marcos) o WHERE o->>'id' = m->>'id' LIMIT 1;
            _was := COALESCE(_was, false);
            IF _done AND NOT _was THEN
              PERFORM public.psi_log_event(NEW.user_id, 'etapa_concluida', 'Etapa concluída: ' || COALESCE(m->>'titulo', ''), NEW.id, NEW.id, m->>'titulo');
              _logged := true;
            ELSIF _was AND NOT _done THEN
              PERFORM public.psi_log_event(NEW.user_id, 'etapa_reaberta', 'Etapa reaberta: ' || COALESCE(m->>'titulo', ''), NEW.id, NEW.id, m->>'titulo');
              _logged := true;
            END IF;
          END LOOP;
        END IF;
        IF (NEW.planning->'indicadores') IS DISTINCT FROM (OLD.planning->'indicadores') THEN
          PERFORM public.psi_log_event(NEW.user_id, 'planejamento_indicadores', 'Indicadores do planejamento alterados em ' || NEW.nome, NEW.id, NEW.id, NEW.nome, interval '5 minutes');
          _logged := true;
        END IF;
        IF jsonb_typeof(NEW.planning->'aprendizados') = 'array' THEN
          _old_len := 0;
          IF jsonb_typeof(OLD.planning->'aprendizados') = 'array' THEN _old_len := jsonb_array_length(OLD.planning->'aprendizados'); END IF;
          IF jsonb_array_length(NEW.planning->'aprendizados') > _old_len THEN
            PERFORM public.psi_log_event(NEW.user_id, 'aprendizado', 'Aprendizado registrado: ' || left(COALESCE(NEW.planning->'aprendizados'->-1->>'texto', ''), 200), NEW.id, NEW.id, NEW.nome);
            _logged := true;
          END IF;
        END IF;
        IF NOT _logged AND (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
          PERFORM public.psi_log_event(NEW.user_id, 'projeto_editado', NEW.nome, NEW.id, NEW.id, NEW.nome, interval '15 minutes');
        END IF;
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_journal_entries' THEN
      IF TG_OP = 'INSERT' THEN
        PERFORM public.psi_log_event(NEW.user_id, 'diario', 'Registro do diário de ' || to_char(NEW.dia, 'DD/MM/YYYY'), NEW.id, NEW.project_id, to_char(NEW.dia, 'DD/MM/YYYY'));
      ELSIF TG_OP = 'UPDATE' THEN
        IF (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
          PERFORM public.psi_log_event(NEW.user_id, 'diario_editado', 'Diário de ' || to_char(NEW.dia, 'DD/MM/YYYY') || ' editado', NEW.id, NEW.project_id, to_char(NEW.dia, 'DD/MM/YYYY'), interval '30 minutes');
        END IF;
      ELSE
        PERFORM public.psi_log_event(OLD.user_id, 'diario_excluido', 'Diário de ' || to_char(OLD.dia, 'DD/MM/YYYY') || ' excluído', OLD.id, OLD.project_id, to_char(OLD.dia, 'DD/MM/YYYY'));
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_indicators' THEN
      IF TG_OP = 'INSERT' THEN
        PERFORM public.psi_log_event(NEW.user_id, 'indicador_criado', NEW.nome || ' — meta ' || NEW.meta::text || ' ' || NEW.unidade, NEW.id, NEW.project_id, NEW.nome);
      ELSIF TG_OP = 'UPDATE' THEN
        IF (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
          _nome := NEW.nome;
          IF NEW.meta IS DISTINCT FROM OLD.meta THEN _nome := NEW.nome || ' — meta de ' || OLD.meta::text || ' para ' || NEW.meta::text; END IF;
          PERFORM public.psi_log_event(NEW.user_id, 'indicador_alterado', _nome, NEW.id, NEW.project_id, NEW.nome);
        END IF;
      ELSE
        PERFORM public.psi_log_event(OLD.user_id, 'indicador_excluido', OLD.nome, OLD.id, OLD.project_id, OLD.nome);
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_indicator_records' THEN
      IF TG_OP = 'INSERT' THEN
        SELECT i.nome, i.project_id, i.unidade INTO _nome, _proj, _un FROM public.psi_indicators i WHERE i.id = NEW.indicator_id;
        PERFORM public.psi_log_event(NEW.user_id, 'indicador', COALESCE(_nome, 'Indicador') || ': ' || NEW.valor::text || COALESCE(' ' || _un, '') || ' em ' || to_char(NEW.data, 'DD/MM/YYYY'), NEW.indicator_id, _proj, _nome);
      ELSIF TG_OP = 'DELETE' THEN
        SELECT i.nome, i.project_id INTO _nome, _proj FROM public.psi_indicators i WHERE i.id = OLD.indicator_id;
        PERFORM public.psi_log_event(OLD.user_id, 'indicador_registro_excluido', COALESCE(_nome, 'Indicador') || ': registro de ' || to_char(OLD.data, 'DD/MM/YYYY') || ' excluído', OLD.indicator_id, _proj, _nome);
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_maps' THEN
      IF TG_OP = 'INSERT' THEN
        PERFORM public.psi_log_event(NEW.user_id, 'mapa_iniciado', 'Meu Mapa iniciado', NEW.id, NULL, 'Meu Mapa');
      ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
          PERFORM public.psi_log_event(NEW.user_id, 'mapa_concluido', 'Meu Mapa concluído', NEW.id, NULL, 'Meu Mapa');
        ELSIF NEW.answers IS DISTINCT FROM OLD.answers OR NEW.story IS DISTINCT FROM OLD.story OR NEW.feedback IS DISTINCT FROM OLD.feedback THEN
          _nome := 'Meu Mapa atualizado';
          IF jsonb_typeof(NEW.answers) = 'object' THEN _nome := _nome || ' (' || (SELECT count(*) FROM jsonb_object_keys(NEW.answers))::text || ' respostas)'; END IF;
          PERFORM public.psi_log_event(NEW.user_id, 'mapa_atualizado', _nome, NEW.id, NULL, 'Meu Mapa', interval '30 minutes');
        END IF;
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_pattern_feedback' THEN
      IF TG_OP = 'INSERT' OR NEW.resposta IS DISTINCT FROM OLD.resposta OR NEW.comentario IS DISTINCT FROM OLD.comentario THEN
        PERFORM public.psi_log_event(NEW.user_id, 'padrao_resposta', 'Respondeu a um padrão do diário: ' || NEW.resposta, NULL, NULL, NEW.pattern_id, interval '1 minute');
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_signal_feedback' THEN
      IF TG_OP = 'INSERT' OR (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
        PERFORM public.psi_log_event(NEW.user_id, 'sinal_resposta', 'Respondeu a um sinal de atenção: ' || NEW.resposta, NULL, NULL, NEW.signal_id, interval '1 minute');
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_mentor_links' THEN
      IF TG_OP = 'UPDATE' AND auth.uid() = NEW.participant_id THEN
        IF NEW.status IS DISTINCT FROM OLD.status THEN
          PERFORM public.psi_log_event(NEW.participant_id, 'mentor_vinculo', 'Convite de mentor: ' || NEW.status, NEW.id, NULL, 'Mentor');
        END IF;
        IF NEW.compartilha_diario IS DISTINCT FROM OLD.compartilha_diario THEN
          _nome := 'desligado';
          IF NEW.compartilha_diario THEN _nome := 'ligado'; END IF;
          PERFORM public.psi_log_event(NEW.participant_id, 'mentor_vinculo', 'Compartilhamento do diário com o mentor: ' || _nome, NEW.id, NULL, 'Mentor');
        END IF;
      ELSIF TG_OP = 'DELETE' AND auth.uid() = OLD.participant_id THEN
        PERFORM public.psi_log_event(OLD.participant_id, 'mentor_vinculo', 'Vínculo com mentor encerrado', OLD.id, NULL, 'Mentor');
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_ai_messages' THEN
      IF NEW.role = 'user' THEN
        PERFORM public.psi_log_event(NEW.user_id, 'mentor_ia', 'Conversou com o Mentor IA', NULL, NULL, 'Mentor IA', interval '10 minutes');
      END IF;

    ELSIF TG_TABLE_NAME = 'psi_account_details' THEN
      IF TG_OP = 'INSERT' THEN
        PERFORM public.psi_log_event(NEW.user_id, 'cadastro', 'Cadastro preenchido', NULL, NULL, 'Cadastro');
      ELSIF (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
        PERFORM public.psi_log_event(NEW.user_id, 'cadastro_atualizado', 'Dados de cadastro alterados', NULL, NULL, 'Cadastro', interval '5 minutes');
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.psi_log_activity() FROM public, anon, authenticated;

DROP TRIGGER psi_log_actions ON public.psi_project_actions;
DROP TRIGGER psi_log_journal ON public.psi_journal_entries;
DROP TRIGGER psi_log_records ON public.psi_indicator_records;
DROP TRIGGER psi_log_projects ON public.psi_projects;
DROP TRIGGER psi_log_maps ON public.psi_maps;
CREATE TRIGGER psi_log_actions AFTER INSERT OR UPDATE OR DELETE ON public.psi_project_actions FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_journal AFTER INSERT OR UPDATE OR DELETE ON public.psi_journal_entries FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_records AFTER INSERT OR DELETE ON public.psi_indicator_records FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_indicators AFTER INSERT OR UPDATE OR DELETE ON public.psi_indicators FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_projects AFTER INSERT OR UPDATE ON public.psi_projects FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_maps AFTER INSERT OR UPDATE ON public.psi_maps FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_pattern_feedback AFTER INSERT OR UPDATE ON public.psi_pattern_feedback FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_signal_feedback AFTER INSERT OR UPDATE ON public.psi_signal_feedback FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_mentor_links AFTER UPDATE OR DELETE ON public.psi_mentor_links FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_ai_messages AFTER INSERT ON public.psi_ai_messages FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_account_details AFTER INSERT OR UPDATE ON public.psi_account_details FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();

-- Sinal de uso: além do tempo, registra o acesso no histórico quando a sessão começa.
CREATE OR REPLACE FUNCTION public.psi_track_heartbeat(_session_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); _new boolean;
BEGIN
  IF uid IS NULL OR _session_id IS NULL THEN RETURN; END IF;
  INSERT INTO public.psi_usage_sessions (id, user_id) VALUES (_session_id, uid)
  ON CONFLICT (id) DO UPDATE SET
    active_seconds = psi_usage_sessions.active_seconds
      + LEAST(GREATEST(EXTRACT(EPOCH FROM now() - psi_usage_sessions.last_seen_at)::int, 0), 120),
    last_seen_at = now()
  WHERE psi_usage_sessions.user_id = uid
  RETURNING (xmax = 0) INTO _new;
  IF _new THEN
    BEGIN
      PERFORM public.psi_log_event(uid, 'acesso', 'Acessou o aplicativo', _session_id, NULL, 'Acesso');
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.psi_track_heartbeat(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.psi_track_heartbeat(uuid) TO authenticated;

-- Retroativo: liga os eventos antigos aos itens e inclui o que ainda não era registrado.
UPDATE public.psi_activity_log l SET ref_id = a.id, project_id = a.project_id, item = a.nome
FROM public.psi_project_actions a
WHERE l.ref_id IS NULL AND l.tipo LIKE 'tarefa_%' AND l.user_id = a.user_id AND split_part(l.descricao, ' → ', 1) = a.nome;
UPDATE public.psi_activity_log l SET ref_id = p.id, project_id = p.id, item = p.nome
FROM public.psi_projects p
WHERE l.ref_id IS NULL AND l.tipo = 'projeto_criado' AND l.user_id = p.user_id AND l.descricao = p.nome;
UPDATE public.psi_activity_log SET item = 'Meu Mapa' WHERE tipo = 'mapa_concluido' AND item IS NULL;

INSERT INTO public.psi_activity_log (user_id, tipo, descricao, ref_id, project_id, item, created_at)
SELECT b.user_id, b.tipo, b.descricao, b.ref_id, b.project_id, b.item, b.created_at FROM (
  SELECT s.user_id, 'acesso' AS tipo, 'Acessou o aplicativo' AS descricao, s.id AS ref_id, NULL::uuid AS project_id, 'Acesso' AS item, s.started_at AS created_at FROM public.psi_usage_sessions s
  UNION ALL SELECT i.user_id, 'indicador_criado', i.nome || ' — meta ' || i.meta::text || ' ' || i.unidade, i.id, i.project_id, i.nome, i.created_at FROM public.psi_indicators i
  UNION ALL SELECT m.user_id, 'mapa_iniciado', 'Meu Mapa iniciado', m.id, NULL, 'Meu Mapa', m.created_at FROM public.psi_maps m
) b WHERE EXISTS (SELECT 1 FROM auth.users u WHERE u.id = b.user_id);

-- Leitura do administrador nas áreas que ainda não tinham.
ALTER POLICY "Mentor and participant view sessions" ON public.psi_mentor_sessions USING (
  ((SELECT auth.uid()) = participant_id)
  OR (((SELECT auth.uid()) = mentor_id) AND (participant_id IN (SELECT public.mentor_participant_ids())))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
ALTER POLICY "Mentor and participant view link" ON public.psi_mentor_links USING (
  ((SELECT auth.uid()) = mentor_id) OR ((SELECT auth.uid()) = participant_id)
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
ALTER POLICY "Owners and mentors view signal feedback" ON public.psi_signal_feedback USING (
  ((SELECT auth.uid()) = user_id) OR (user_id IN (SELECT public.mentor_participant_ids()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

-- Administrador é somente leitura no ambiente dos usuários.
DROP POLICY "Admins can update any profile" ON public.profiles;
ALTER POLICY "Owners and admins can update account details" ON public.psi_account_details
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Owners and mentors insert actions" ON public.psi_project_actions WITH CHECK (
  (((SELECT auth.uid()) = user_id) AND (project_id IN (SELECT psi_projects.id FROM public.psi_projects WHERE psi_projects.user_id = (SELECT auth.uid()))))
  OR ((user_id IN (SELECT public.mentor_participant_ids())) AND (project_id IN (SELECT p.id FROM public.psi_projects p WHERE p.user_id = psi_project_actions.user_id))));