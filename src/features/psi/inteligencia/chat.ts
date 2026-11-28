import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type Modo = 'participante' | 'mentor';
export interface ChatMsg { id: string; role: 'user' | 'assistant'; content: string }

export function useChatHistory(userId: string | undefined, modo: Modo, participantId: string | null) {
  return useQuery({
    queryKey: ['psi-ai-chat', userId, modo, participantId], enabled: !!userId,
    queryFn: async () => {
      let q = supabase.from('psi_ai_messages').select('id, role, content').eq('user_id', userId!).eq('modo', modo).order('created_at');
      q = participantId ? q.eq('participant_id', participantId) : q.is('participant_id', null);
      const { data, error } = await q;
      if (error) throw error;
      return data as ChatMsg[];
    },
  });
}

export function useClearChat(userId: string | undefined, modo: Modo, participantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      let q = supabase.from('psi_ai_messages').delete().eq('user_id', userId!).eq('modo', modo);
      q = participantId ? q.eq('participant_id', participantId) : q.is('participant_id', null);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['psi-ai-chat', userId, modo, participantId] }),
  });
}

const ERRORS: Record<string, string> = {
  credits: 'Os créditos de IA acabaram. Avise a equipe Iluminnare.',
  rate_limit: 'Muitas mensagens em pouco tempo. Aguarde um instante.',
  forbidden: 'Você não tem autorização para este participante.',
};

/** Envia a mensagem e lê a resposta em partes, conforme chega. */
export async function sendToMentorIA(body: { modo: Modo; participant_id: string | null; message: string; context: string }, onDelta: (t: string) => void) {
  const { data: s } = await supabase.auth.getSession();
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mentor-ia`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.session?.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const e = await res.json().catch(() => ({}));
    throw new Error(ERRORS[e?.error] ?? 'Não consegui responder agora. Tente de novo.');
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  for (;;) { const { done, value } = await reader.read(); if (done) break; onDelta(dec.decode(value, { stream: true })); }
}
