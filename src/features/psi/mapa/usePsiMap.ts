import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Answers } from './engine';

export interface Feedback { status?: 'confirmo' | 'discordo'; texto?: string; contexto?: string }
export interface MapState {
  answers: Answers;
  current_index: number;
  story: Record<string, string>;
  feedback: Record<string, Feedback>;
  completed_at: string | null;
}
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const EMPTY: MapState = { answers: {}, current_index: 0, story: {}, feedback: {}, completed_at: null };

/** Carrega o mapa do participante e salva automaticamente (debounce) a cada alteração. */
export function usePsiMap() {
  const { user } = useAuth();
  const [state, setState] = useState<MapState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const pending = useRef<MapState | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    supabase.from('psi_maps').select('answers, current_index, story, feedback, completed_at').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        if (data) setState({ ...EMPTY, ...(data as unknown as MapState) });
        setLoading(false);
      });
    return () => { alive = false; };
  }, [user]);

  const flush = useCallback(async () => {
    if (!user || !pending.current) return;
    const s = pending.current; pending.current = null;
    setStatus('saving');
    const { error } = await supabase.from('psi_maps').upsert({
      user_id: user.id, answers: s.answers, current_index: s.current_index,
      story: s.story, feedback: s.feedback as never, completed_at: s.completed_at,
    }, { onConflict: 'user_id' });
    setStatus(error ? 'error' : 'saved');
  }, [user]);

  const update = useCallback((fn: (s: MapState) => MapState) => {
    setState((prev) => {
      const next = fn(prev);
      pending.current = next;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 700);
      return next;
    });
  }, [flush]);

  // Salva o que estiver pendente ao sair da tela.
  useEffect(() => () => { clearTimeout(timer.current); void flush(); }, [flush]);

  return { state, update, loading, status, signedIn: !!user };
}
