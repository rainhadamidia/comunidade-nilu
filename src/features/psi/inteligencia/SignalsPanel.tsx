import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { useIntelligence } from './context';
import type { Signal } from './signals';

type Resp = 'reconheco' | 'discordo' | 'ignorado';
interface Fb { signal_id: string; resposta: Resp; explicacao: string | null; reflexao: string | null }
const RESP_LABEL: Record<Resp, string> = { reconheco: 'Você reconheceu', discordo: 'Você discordou', ignorado: 'Ignorado' };

function useFeedback(userId?: string) {
  return useQuery({
    queryKey: ['psi-signal-fb', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_signal_feedback').select('signal_id, resposta, explicacao, reflexao').eq('user_id', userId!);
      if (error) throw error;
      return Object.fromEntries((data as Fb[]).map((f) => [f.signal_id, f])) as Record<string, Fb>;
    },
  });
}

/** Sinais de atenção com evidências. readOnly = visão do mentor (vê as respostas do participante). */
export function SignalsPanel({ userId, readOnly = false }: { userId?: string; readOnly?: boolean }) {
  const { data, isLoading } = useIntelligence(userId);
  const fb = useFeedback(userId);
  const [showIgnored, setShowIgnored] = useState(false);
  if (isLoading) return <p className="text-muted-foreground">Analisando seus registros…</p>;
  const signals = data?.signals ?? [];
  const visible = signals.filter((s) => showIgnored || fb.data?.[s.id]?.resposta !== 'ignorado');
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Sinais são hipóteses baseadas nos seus registros, não diagnósticos nem previsões. {readOnly ? 'Veja como o participante respondeu a cada um.' : 'Você decide se fazem sentido.'}</p>
      {!visible.length && <div className="psi-card text-center text-muted-foreground">Nenhum sinal de atenção no momento.</div>}
      {visible.map((s) => <SignalCard key={s.id} s={s} userId={userId!} fb={fb.data?.[s.id]} readOnly={readOnly} />)}
      {signals.some((s) => fb.data?.[s.id]?.resposta === 'ignorado') && (
        <button type="button" onClick={() => setShowIgnored((v) => !v)} className="text-sm text-muted-foreground underline">{showIgnored ? 'Esconder ignorados' : 'Mostrar ignorados'}</button>
      )}
      {!!data?.links.length && (
        <section className="psi-card">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Comportamento e resultado</h3>
          <ul className="space-y-2 text-sm">{data.links.map((l) => <li key={l}>{l}</li>)}</ul>
          <p className="mt-3 text-xs text-muted-foreground">Relação observada nos registros, não uma relação de causa.</p>
        </section>
      )}
    </div>
  );
}

function SignalCard({ s, userId, fb, readOnly }: { s: Signal; userId: string; fb?: Fb; readOnly: boolean }) {
  const qc = useQueryClient();
  const [explicacao, setExp] = useState(fb?.explicacao ?? '');
  const [reflexao, setRef] = useState(fb?.reflexao ?? '');
  const [open, setOpen] = useState(false);
  const save = useMutation({
    mutationFn: async (resposta: Resp) => {
      const { error } = await supabase.from('psi_signal_feedback').upsert({ user_id: userId, signal_id: s.id, resposta, explicacao: explicacao || null, reflexao: reflexao || null, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['psi-signal-fb'] }); qc.invalidateQueries({ queryKey: ['psi-intel'] }); toast.success('Resposta registrada.'); setOpen(false); },
    onError: () => toast.error('Não foi possível salvar.'),
  });
  const Row = ({ t, v }: { t: string; v: string }) => <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t}</p><p className="mt-0.5">{v}</p></div>;
  return (
    <article className={cn('psi-card space-y-3', fb?.resposta === 'ignorado' && 'opacity-60')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{s.padrao}</h3>
        {fb && <span className="rounded-full border border-primary/50 px-2.5 py-0.5 text-xs text-primary">{RESP_LABEL[fb.resposta]}</span>}
      </div>
      <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Evidências</p><ul className="mt-0.5 list-disc pl-5">{s.evidencias.map((e) => <li key={e}>{e}</li>)}</ul></div>
      <Row t="Hipótese" v={s.hipotese} />
      <Row t="Pergunta" v={s.pergunta} />
      <div className="grid gap-3 sm:grid-cols-2"><Row t="Ajuste sugerido" v={s.ajuste} /><Row t="Próximo passo" v={s.proximoPasso} /></div>
      {fb?.explicacao && <p className="text-sm"><span className="text-muted-foreground">Explicação:</span> {fb.explicacao}</p>}
      {fb?.reflexao && <p className="text-sm"><span className="text-muted-foreground">Reflexão:</span> {fb.reflexao}</p>}
      {!readOnly && (
        <>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" onClick={() => save.mutate('reconheco')} disabled={save.isPending}>Reconheço</Button>
            <Button size="sm" variant="outline" onClick={() => save.mutate('discordo')} disabled={save.isPending}>Discordo</Button>
            <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>Explicar / refletir</Button>
            <Button size="sm" variant="ghost" onClick={() => save.mutate('ignorado')} disabled={save.isPending}>Ignorar</Button>
          </div>
          {open && (
            <div className="space-y-2">
              <Textarea aria-label="Explicação" placeholder="Explique o contexto: o que aconteceu de verdade?" value={explicacao} onChange={(e) => setExp(e.target.value)} />
              <Textarea aria-label="Reflexão" placeholder={s.pergunta} value={reflexao} onChange={(e) => setRef(e.target.value)} />
              <Button size="sm" onClick={() => save.mutate(fb?.resposta ?? 'reconheco')} disabled={save.isPending}>Salvar reflexão</Button>
            </div>
          )}
        </>
      )}
    </article>
  );
}
