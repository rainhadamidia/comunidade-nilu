import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface UserReport {
  user_id: string; nome: string; email: string; empresa: string | null; criado_em: string;
  ultimo_acesso: string | null; ultimo_sinal: string | null; dias_ativos: number; segundos_uso: number;
  tarefas_concluidas: number; tarefas_pendentes: number; tarefas_atrasadas: number; tarefas_nao_concluidas: number; atividades: number;
}
export interface DailyRow { dia: string; user_id: string; segundos_uso: number; tarefas_concluidas: number; atividades: number }
export interface ActivityRow { id: number; user_id: string; tipo: string; descricao: string; created_at: string; item: string | null; project_id: string | null; ref_id: string | null }
export interface ActivityFilter { projectId?: string; tipos?: readonly string[] }
export interface AdminTask { id: string; nome: string; status: string; prazo: string | null; status_changed_at: string | null; created_at: string }

/** A liberação de verdade acontece no banco; isto só decide o que a tela mostra. */
export function useIsAdmin(userId?: string) {
  return useQuery({
    queryKey: ['psi-is-admin', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('has_role', { _user_id: userId!, _role: 'admin' });
      if (error) throw error;
      return !!data;
    },
  });
}

export function useUsersReport(de: string, ate: string) {
  return useQuery({
    queryKey: ['admin-users', de, ate], refetchInterval: 15_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_users_report', { _from: de, _to: ate });
      if (error) throw error;
      return (data ?? []) as UserReport[];
    },
  });
}

export function useDailyReport(de: string, ate: string, userId?: string) {
  return useQuery({
    queryKey: ['admin-daily', de, ate, userId ?? null],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_daily_report', { _from: de, _to: ate, _user: userId || undefined });
      if (error) throw error;
      return (data ?? []) as DailyRow[];
    },
  });
}

const PAGE = 1000;
/** Todas as atividades do período, lidas em páginas (datas no horário de Brasília). */
export async function fetchActivities(de: string, ate: string, userId?: string, max = Infinity, filter: ActivityFilter = {}): Promise<ActivityRow[]> {
  const out: ActivityRow[] = [];
  while (out.length < max) {
    let q = supabase.from('psi_activity_log').select('id, user_id, tipo, descricao, created_at, item, project_id, ref_id')
      .gte('created_at', `${de}T00:00:00-03:00`).lte('created_at', `${ate}T23:59:59.999-03:00`)
      .order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(out.length, out.length + Math.min(PAGE, max - out.length) - 1);
    if (userId) q = q.eq('user_id', userId);
    if (filter.projectId) q = q.eq('project_id', filter.projectId);
    if (filter.tipos?.length) q = q.in('tipo', [...filter.tipos]);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...((data ?? []) as ActivityRow[]));
    if (!data?.length) break;
  }
  return out;
}

export const RECENT_LIMIT = 200;
export function useActivities(de: string, ate: string, userId?: string) {
  return useQuery({ queryKey: ['admin-activities', de, ate, userId ?? null], queryFn: () => fetchActivities(de, ate, userId, RECENT_LIMIT) });
}

export const TIMELINE_LIMIT = 500;
/** Linha do tempo de um usuário, com filtros de período, projeto e tipo de atividade. */
export function useTimeline(de: string, ate: string, userId: string | undefined, projectId: string, grupo: string, tipos?: readonly string[]) {
  return useQuery({
    queryKey: ['admin-timeline', de, ate, userId, projectId, grupo], enabled: !!userId,
    queryFn: () => fetchActivities(de, ate, userId, TIMELINE_LIMIT, { projectId: projectId || undefined, tipos }),
  });
}

/** Duração de cada acesso do período (id da sessão → segundos de uso). */
export function useUsageSessions(de: string, ate: string, userId?: string) {
  return useQuery({
    queryKey: ['admin-sessions', de, ate, userId], enabled: !!userId,
    queryFn: async () => {
      const out = new Map<string, number>();
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase.from('psi_usage_sessions').select('id, active_seconds').eq('user_id', userId!)
          .gte('started_at', `${de}T00:00:00-03:00`).lte('started_at', `${ate}T23:59:59.999-03:00`).order('started_at').order('id').range(from, from + PAGE - 1);
        if (error) throw error;
        (data ?? []).forEach((s) => out.set(s.id, s.active_seconds));
        if (!data?.length) break;
      }
      return out;
    },
  });
}

export interface MirrorSession { id: string; data: string; tema: string; objetivo: string | null; situacao: string | null; insights: string | null; bloqueios: string | null; decisoes: string | null; intervencoes: string | null; acoes_combinadas: string | null; prazos: string | null; proxima_sessao: string | null; mentor_id: string }
/** Mentoria do usuário: vínculos e sessões compartilhadas com ele (as notas privadas do mentor ficam de fora). */
export function useMentoria(userId?: string) {
  return useQuery({
    queryKey: ['admin-mentoria', userId], enabled: !!userId,
    queryFn: async () => {
      const [links, sess] = await Promise.all([
        supabase.from('psi_mentor_links').select('id, mentor_id, status, compartilha_diario, created_at').eq('participant_id', userId!),
        supabase.from('psi_mentor_sessions').select('id, data, tema, objetivo, situacao, insights, bloqueios, decisoes, intervencoes, acoes_combinadas, prazos, proxima_sessao, mentor_id').eq('participant_id', userId!).order('data', { ascending: false }),
      ]);
      if (links.error) throw links.error; if (sess.error) throw sess.error;
      const ids = [...new Set([...(links.data ?? []).map((l) => l.mentor_id), ...(sess.data ?? []).map((s) => s.mentor_id)])];
      const names = new Map<string, string>();
      if (ids.length) {
        const { data, error } = await supabase.from('profiles').select('user_id, display_name, email').in('user_id', ids);
        if (error) throw error;
        (data ?? []).forEach((p) => names.set(p.user_id, p.display_name || p.email));
      }
      return { links: links.data ?? [], sessions: (sess.data ?? []) as MirrorSession[], names };
    },
  });
}
