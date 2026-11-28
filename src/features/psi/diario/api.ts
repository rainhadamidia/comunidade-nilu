import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Entry {
  id: string; dia: string; modo: 'rapido' | 'completo'; respostas: Record<string, string>; comportamentos: string[];
  project_id: string | null; action_id: string | null; meta: string | null; indicador: string | null; competencia: string | null; bloqueio: string | null;
}
export type EntryDraft = Omit<Entry, 'id'>;
const COLS = 'id, dia, modo, respostas, comportamentos, project_id, action_id, meta, indicador, competencia, bloqueio';

export function useEntries(userId?: string) {
  return useQuery({
    queryKey: ['psi-journal', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_journal_entries').select(COLS).eq('user_id', userId!).order('dia', { ascending: false });
      if (error) throw error;
      return data as unknown as Entry[];
    },
  });
}

/** Um registro por dia: salvar de novo atualiza o mesmo dia. */
export function useSaveEntry(userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: EntryDraft) => {
      const { error } = await supabase.from('psi_journal_entries').upsert({ ...e, user_id: userId }, { onConflict: 'user_id,dia' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['psi-journal'] }),
  });
}

export function usePatternFeedback(userId?: string) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['psi-pattern-feedback', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_pattern_feedback').select('pattern_id, resposta').eq('user_id', userId!);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.pattern_id, r.resposta])) as Record<string, string>;
    },
  });
  const m = useMutation({
    mutationFn: async ({ pattern_id, resposta }: { pattern_id: string; resposta: 'faz_sentido' | 'nao_concordo' }) => {
      const { error } = await supabase.from('psi_pattern_feedback').upsert({ user_id: userId!, pattern_id, resposta, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['psi-pattern-feedback'] }),
  });
  return { data: q.data ?? {}, save: m };
}
