import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Planning } from '../projeto/engine';
import type { ActionStatus } from './content';

export interface Task {
  id: string; project_id: string; nome: string; descricao: string | null; responsavel: string | null;
  data_inicio: string | null; prazo: string | null; prioridade: 'alta' | 'media' | 'baixa'; gut_score: number | null;
  competencia: string | null; bloqueio: string | null; indicador: string | null; origem: 'participante' | 'mentor';
  status: ActionStatus; resultado: string | null; comentario: string | null; evidencia: string | null; motivo_nao: string | null; feita: boolean; created_at: string;
  orientacao?: string | null; resultado_esperado?: string | null;
}
export type NewTask = Omit<Task, 'id' | 'origem' | 'feita' | 'motivo_nao' | 'created_at'>;

const COLS = 'id, project_id, nome, descricao, responsavel, data_inicio, prazo, prioridade, gut_score, competencia, bloqueio, indicador, origem, status, resultado, comentario, evidencia, motivo_nao, feita, created_at, orientacao, resultado_esperado';

/** Todas as ações do participante, de todos os projetos — inclui as criadas pelo mentor. */
export function useAllTasks(userId?: string) {
  return useQuery({
    queryKey: ['psi-tasks', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_project_actions').select(COLS).eq('user_id', userId!).order('prazo', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data as unknown as Task[];
    },
  });
}

export function useTaskMutations(userId: string) {
  const qc = useQueryClient();
  const done = () => { qc.invalidateQueries({ queryKey: ['psi-tasks'] }); qc.invalidateQueries({ queryKey: ['psi-actions'] }); };
  return {
    create: useMutation({
      mutationFn: async (t: NewTask) => {
        const { error } = await supabase.from('psi_project_actions').insert({ ...t, user_id: userId });
        if (error) throw error;
      }, onSuccess: done,
    }),
    update: useMutation({
      mutationFn: async ({ id, ...patch }: Partial<Task> & { id: string }) => {
        const { error } = await supabase.from('psi_project_actions').update(patch).eq('id', id);
        if (error) throw error;
      }, onSuccess: done,
    }),
  };
}

/** Aprendizados do ciclo ficam no planejamento do projeto. */
export function useSaveLearning() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, planning, texto }: { projectId: string; planning: Planning; texto: string }) => {
      const aprendizados = [...(planning.aprendizados ?? []), { data: new Date().toISOString(), texto }];
      const { error } = await supabase.from('psi_projects').update({ planning: { ...planning, aprendizados } as never }).eq('id', projectId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['psi-projects'] }),
  });
}
