import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface UserReport {
  user_id: string; nome: string; email: string; empresa: string | null; criado_em: string;
  ultimo_acesso: string | null; ultimo_sinal: string | null; dias_ativos: number; segundos_uso: number;
  tarefas_concluidas: number; tarefas_pendentes: number; tarefas_atrasadas: number; tarefas_nao_concluidas: number; atividades: number;
}
export interface DailyRow { dia: string; user_id: string; segundos_uso: number; tarefas_concluidas: number; atividades: number }
export interface ActivityRow { id: number; user_id: string; tipo: string; descricao: string; created_at: string }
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
export async function fetchActivities(de: string, ate: string, userId?: string, max = Infinity): Promise<ActivityRow[]> {
  const out: ActivityRow[] = [];
  while (out.length < max) {
    let q = supabase.from('psi_activity_log').select('id, user_id, tipo, descricao, created_at')
      .gte('created_at', `${de}T00:00:00-03:00`).lte('created_at', `${ate}T23:59:59.999-03:00`)
      .order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(out.length, out.length + Math.min(PAGE, max - out.length) - 1);
    if (userId) q = q.eq('user_id', userId);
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

export function useUserTasks(userId?: string) {
  return useQuery({
    queryKey: ['admin-tasks', userId], enabled: !!userId,
    queryFn: async () => {
      const out: AdminTask[] = [];
      for (;;) {
        const { data, error } = await supabase.from('psi_project_actions').select('id, nome, status, prazo, status_changed_at, created_at')
          .eq('user_id', userId!).order('created_at', { ascending: false }).order('id').range(out.length, out.length + PAGE - 1);
        if (error) throw error;
        out.push(...((data ?? []) as AdminTask[]));
        if (!data?.length) break;
      }
      return out;
    },
  });
}
