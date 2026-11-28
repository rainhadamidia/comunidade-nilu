import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Details, Planning } from './engine';

export interface Project { id: string; nome: string; objetivo: string; deadline: string | null; status: string; details: Details; planning: Planning; created_at: string }
export interface Action { id: string; project_id: string; nome: string; descricao: string | null; responsavel: string | null; prazo: string | null; prioridade: 'alta' | 'media' | 'baixa'; gut_score: number | null; competencia: string | null; indicador: string | null; feita: boolean }

const COLS = 'id, nome, objetivo, deadline, status, details, planning, created_at';

export function useProjects(userId?: string) {
  return useQuery({
    queryKey: ['psi-projects', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_projects').select(COLS).eq('user_id', userId!).order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as Project[];
    },
  });
}

export function useProject(id?: string) {
  return useQuery({
    queryKey: ['psi-project', id], enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_projects').select(COLS).eq('id', id!).maybeSingle();
      if (error) throw error;
      return data as unknown as Project | null;
    },
  });
}

export function useActions(projectId?: string) {
  return useQuery({
    queryKey: ['psi-actions', projectId], enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_project_actions')
        .select('id, project_id, nome, descricao, responsavel, prazo, prioridade, gut_score, competencia, indicador, feita').eq('project_id', projectId!);
      if (error) throw error;
      return data as Action[];
    },
  });
}

export function useMapAnswers(userId?: string) {
  return useQuery({
    queryKey: ['psi-map-answers', userId], enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase.from('psi_maps').select('answers').eq('user_id', userId!).maybeSingle();
      return (data?.answers as Record<string, number | string> | undefined) ?? null;
    },
  });
}

export function useSavePlanning(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (planning: Planning) => {
      const { error } = await supabase.from('psi_projects').update({ planning: planning as never }).eq('id', projectId);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['psi-projects'] }); },
  });
}

export function useActionMutations(projectId: string, userId: string) {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['psi-actions', projectId] });
  return {
    create: useMutation({
      mutationFn: async (a: Omit<Action, 'id' | 'project_id' | 'feita'>) => {
        const { error } = await supabase.from('psi_project_actions').insert({ ...a, project_id: projectId, user_id: userId });
        if (error) throw error;
      }, onSuccess: done,
    }),
    toggle: useMutation({
      mutationFn: async ({ id, feita }: { id: string; feita: boolean }) => {
        const { error } = await supabase.from('psi_project_actions').update({ feita }).eq('id', id);
        if (error) throw error;
      }, onSuccess: done,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => {
        const { error } = await supabase.from('psi_project_actions').delete().eq('id', id);
        if (error) throw error;
      }, onSuccess: done,
    }),
  };
}
