CREATE TABLE public.psi_usage_sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  active_seconds integer NOT NULL DEFAULT 0
);
CREATE INDEX psi_usage_sessions_user_idx ON public.psi_usage_sessions (user_id, started_at DESC);
CREATE INDEX psi_usage_sessions_seen_idx ON public.psi_usage_sessions (last_seen_at DESC);
GRANT SELECT ON public.psi_usage_sessions TO authenticated;
GRANT ALL ON public.psi_usage_sessions TO service_role;
ALTER TABLE public.psi_usage_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view usage sessions" ON public.psi_usage_sessions FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE TABLE public.psi_activity_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  descricao text NOT NULL,
  ref_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX psi_activity_log_user_idx ON public.psi_activity_log (user_id, created_at DESC);
CREATE INDEX psi_activity_log_created_idx ON public.psi_activity_log (created_at DESC);
GRANT SELECT ON public.psi_activity_log TO authenticated;
GRANT ALL ON public.psi_activity_log TO service_role;
ALTER TABLE public.psi_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view activity log" ON public.psi_activity_log FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

-- Sinal de uso: horário sempre do servidor; cada pessoa só atualiza a própria sessão.
CREATE FUNCTION public.psi_track_heartbeat(_session_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL OR _session_id IS NULL THEN RETURN; END IF;
  INSERT INTO public.psi_usage_sessions (id, user_id) VALUES (_session_id, uid)
  ON CONFLICT (id) DO UPDATE SET
    active_seconds = psi_usage_sessions.active_seconds
      + LEAST(GREATEST(EXTRACT(EPOCH FROM now() - psi_usage_sessions.last_seen_at)::int, 0), 120),
    last_seen_at = now()
  WHERE psi_usage_sessions.user_id = uid;
END $$;
REVOKE EXECUTE ON FUNCTION public.psi_track_heartbeat(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.psi_track_heartbeat(uuid) TO authenticated;

-- Histórico de atividades: nunca impede a gravação original.
CREATE FUNCTION public.psi_log_activity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _tipo text; _desc text;
BEGIN
  BEGIN
    IF TG_TABLE_NAME = 'psi_project_actions' THEN
      IF TG_OP = 'INSERT' THEN _tipo := 'tarefa_criada'; _desc := NEW.nome;
      ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
        _tipo := CASE WHEN NEW.status = 'concluida' THEN 'tarefa_concluida' ELSE 'tarefa_atualizada' END;
        _desc := NEW.nome || ' → ' || NEW.status;
      END IF;
    ELSIF TG_TABLE_NAME = 'psi_journal_entries' THEN
      _tipo := 'diario'; _desc := 'Registro do diário de ' || to_char(NEW.dia, 'DD/MM/YYYY');
    ELSIF TG_TABLE_NAME = 'psi_indicator_records' THEN
      _tipo := 'indicador'; _desc := 'Registro de indicador: ' || NEW.valor::text;
    ELSIF TG_TABLE_NAME = 'psi_projects' THEN
      _tipo := 'projeto_criado'; _desc := NEW.nome;
    ELSIF TG_TABLE_NAME = 'psi_maps' THEN
      IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN _tipo := 'mapa_concluido'; _desc := 'Meu Mapa concluído'; END IF;
    END IF;
    IF _tipo IS NOT NULL THEN
      INSERT INTO public.psi_activity_log (user_id, tipo, descricao, ref_id) VALUES (NEW.user_id, _tipo, _desc, NULL);
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.psi_log_activity() FROM public, anon, authenticated;

CREATE TRIGGER psi_log_actions AFTER INSERT OR UPDATE ON public.psi_project_actions FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_journal AFTER INSERT ON public.psi_journal_entries FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_records AFTER INSERT ON public.psi_indicator_records FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_projects AFTER INSERT ON public.psi_projects FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();
CREATE TRIGGER psi_log_maps AFTER UPDATE ON public.psi_maps FOR EACH ROW EXECUTE FUNCTION public.psi_log_activity();

-- O que já existia entra no histórico (somente de contas que ainda existem).
INSERT INTO public.psi_activity_log (user_id, tipo, descricao, created_at)
SELECT b.user_id, b.tipo, b.descricao, b.created_at FROM (
  SELECT user_id, 'tarefa_criada' AS tipo, nome AS descricao, created_at FROM public.psi_project_actions
  UNION ALL SELECT user_id, 'tarefa_concluida', nome || ' → concluida', COALESCE(status_changed_at, updated_at) FROM public.psi_project_actions WHERE status = 'concluida'
  UNION ALL SELECT user_id, 'diario', 'Registro do diário de ' || to_char(dia, 'DD/MM/YYYY'), created_at FROM public.psi_journal_entries
  UNION ALL SELECT user_id, 'indicador', 'Registro de indicador: ' || valor::text, created_at FROM public.psi_indicator_records
  UNION ALL SELECT user_id, 'projeto_criado', nome, created_at FROM public.psi_projects
  UNION ALL SELECT user_id, 'mapa_concluido', 'Meu Mapa concluído', completed_at FROM public.psi_maps WHERE completed_at IS NOT NULL
) b WHERE EXISTS (SELECT 1 FROM auth.users u WHERE u.id = b.user_id);

-- Relatório por usuário no período (datas no horário de Brasília).
CREATE FUNCTION public.admin_users_report(_from date, _to date)
RETURNS TABLE (user_id uuid, nome text, email text, empresa text, criado_em timestamptz, ultimo_acesso timestamptz, ultimo_sinal timestamptz,
  dias_ativos integer, segundos_uso bigint, tarefas_concluidas integer, tarefas_pendentes integer, tarefas_atrasadas integer, tarefas_nao_concluidas integer, atividades integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'Acesso restrito a administradores' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
  SELECT u.id,
    COALESCE(NULLIF(p.display_name, ''), split_part(u.email, '@', 1))::text,
    u.email::text, d.company_name, u.created_at,
    GREATEST(s.ultimo, u.last_sign_in_at), s.ultimo,
    COALESCE((SELECT count(DISTINCT x.dia) FROM (
        SELECT (ss.started_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia FROM public.psi_usage_sessions ss WHERE ss.user_id = u.id
        UNION SELECT (l.created_at AT TIME ZONE 'America/Sao_Paulo')::date FROM public.psi_activity_log l WHERE l.user_id = u.id
      ) x WHERE x.dia BETWEEN _from AND _to), 0)::int,
    COALESCE((SELECT sum(ss.active_seconds) FROM public.psi_usage_sessions ss WHERE ss.user_id = u.id
      AND (ss.started_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to), 0)::bigint,
    COALESCE(t.concluidas, 0)::int, COALESCE(t.pendentes, 0)::int, COALESCE(t.atrasadas, 0)::int, COALESCE(t.nao_concluidas, 0)::int,
    COALESCE((SELECT count(*) FROM public.psi_activity_log l WHERE l.user_id = u.id
      AND (l.created_at AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to), 0)::int
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.user_id = u.id
  LEFT JOIN public.psi_account_details d ON d.user_id = u.id
  LEFT JOIN LATERAL (SELECT max(ss.last_seen_at) AS ultimo FROM public.psi_usage_sessions ss WHERE ss.user_id = u.id) s ON true
  LEFT JOIN LATERAL (
    SELECT
      count(*) FILTER (WHERE a.status = 'concluida' AND (COALESCE(a.status_changed_at, a.updated_at) AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to) AS concluidas,
      count(*) FILTER (WHERE a.status IN ('nao_iniciada', 'em_andamento', 'bloqueada') AND (a.prazo IS NULL OR a.prazo >= hoje)) AS pendentes,
      count(*) FILTER (WHERE a.status IN ('nao_iniciada', 'em_andamento', 'bloqueada') AND a.prazo < hoje) AS atrasadas,
      count(*) FILTER (WHERE a.status IN ('parcial', 'nao_realizada') AND (COALESCE(a.status_changed_at, a.updated_at) AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN _from AND _to) AS nao_concluidas
    FROM public.psi_project_actions a WHERE a.user_id = u.id
  ) t ON true
  ORDER BY 2;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_users_report(date, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_users_report(date, date) TO authenticated;

-- Resumo diário por usuário no período.
CREATE FUNCTION public.admin_daily_report(_from date, _to date, _user uuid DEFAULT NULL)
RETURNS TABLE (dia date, user_id uuid, segundos_uso bigint, tarefas_concluidas integer, atividades integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'Acesso restrito a administradores' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
  SELECT x.dia, x.user_id, sum(x.seg)::bigint, sum(x.conc)::int, sum(x.ativ)::int FROM (
    SELECT (ss.started_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia, ss.user_id, ss.active_seconds::bigint AS seg, 0 AS conc, 0 AS ativ
      FROM public.psi_usage_sessions ss
    UNION ALL
    SELECT (l.created_at AT TIME ZONE 'America/Sao_Paulo')::date, l.user_id, 0, (l.tipo = 'tarefa_concluida')::int, 1
      FROM public.psi_activity_log l
  ) x
  WHERE x.dia BETWEEN _from AND _to AND (_user IS NULL OR x.user_id = _user)
  GROUP BY x.dia, x.user_id
  ORDER BY x.dia DESC, x.user_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_daily_report(date, date, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_daily_report(date, date, uuid) TO authenticated;