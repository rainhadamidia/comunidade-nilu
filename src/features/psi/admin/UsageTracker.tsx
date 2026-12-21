import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const BEAT_MS = 45_000;
const NEW_SESSION_AFTER_MS = 30 * 60_000;

/** Envia um sinal de uso enquanto a pessoa está com o app aberto e visível. Não mostra nada na tela. */
export function UsageTracker() {
  const { user } = useAuth();
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const key = `psi-usage-session:${userId}`;
    const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
    const beat = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      // A mesma sessão continua entre recarregamentos e abas; uma nova começa após 30 min parado ou na virada do dia.
      let saved: { id?: string; last?: number } = {};
      try { saved = JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { /* sem armazenamento local */ }
      const keep = saved.id && saved.last && now - saved.last <= NEW_SESSION_AFTER_MS && sameDay(now, saved.last);
      const sessionId = keep ? saved.id! : crypto.randomUUID();
      try { localStorage.setItem(key, JSON.stringify({ id: sessionId, last: now })); } catch { /* idem */ }
      supabase.rpc('psi_track_heartbeat', { _session_id: sessionId }).then(() => undefined, () => undefined);
    };
    beat();
    const timer = window.setInterval(beat, BEAT_MS);
    document.addEventListener('visibilitychange', beat);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', beat); };
  }, [userId]);
  return null;
}
