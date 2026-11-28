import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Freq } from './content';

export interface Indicator { id: string; project_id: string | null; nome: string; descricao: string | null; mede: string | null; unidade: string; meta: number; valor_inicial: number; frequencia: Freq; created_at: string }
export interface IndRecord { id: string; indicator_id: string; valor: number; data: string; nota: string | null }
export type NewIndicator = Omit<Indicator, 'id' | 'created_at'>;

export function useIndicators(userId?: string) {
  return useQuery({
    queryKey: ['psi-indicators', userId], enabled: !!userId,
    queryFn: async () => {
      const [i, r] = await Promise.all([
        supabase.from('psi_indicators').select('id, project_id, nome, descricao, mede, unidade, meta, valor_inicial, frequencia, created_at').eq('user_id', userId!).order('created_at'),
        supabase.from('psi_indicator_records').select('id, indicator_id, valor, data, nota').eq('user_id', userId!).order('data'),
      ]);
      if (i.error) throw i.error; if (r.error) throw r.error;
      return { indicators: i.data as unknown as Indicator[], records: r.data as unknown as IndRecord[] };
    },
  });
}

export function useIndicatorMutations(userId: string) {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: ['psi-indicators'] });
  return {
    create: useMutation({ mutationFn: async (n: NewIndicator) => { const { error } = await supabase.from('psi_indicators').insert({ ...n, user_id: userId }); if (error) throw error; }, onSuccess: done }),
    remove: useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from('psi_indicators').delete().eq('id', id); if (error) throw error; }, onSuccess: done }),
    record: useMutation({ mutationFn: async (r: { indicator_id: string; valor: number; data: string; nota: string | null }) => { const { error } = await supabase.from('psi_indicator_records').insert({ ...r, user_id: userId }); if (error) throw error; }, onSuccess: done }),
  };
}
