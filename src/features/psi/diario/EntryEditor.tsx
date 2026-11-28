import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { DIMENSIONS } from '../mapa/content';
import type { Project } from '../projeto/api';
import type { Task } from '../acoes/api';
import { SaveIndicator } from '../mapa/SaveIndicator';
import { BEHAVIORS, QUESTIONS, WELCOME } from './content';
import type { Entry, EntryDraft } from './api';
import { useSaveEntry } from './api';

const COMPS = Object.values(DIMENSIONS).filter((d) => d.kind === 'competencia');
const BLOCKS = Object.values(DIMENSIONS).filter((d) => d.kind !== 'competencia');
const sel = 'mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-sm';

/** Registro guiado, uma pergunta por vez, salvo automaticamente. */
export function EntryEditor({ userId, dia, existing, projects, tasks, onClose }: { userId: string; dia: string; existing?: Entry; projects: Project[]; tasks: Task[]; onClose: () => void }) {
  const [d, setD] = useState<EntryDraft>(() => existing ? { ...existing } : { dia, modo: 'rapido', respostas: {}, comportamentos: [], project_id: projects[0]?.id ?? null, action_id: null, meta: null, indicador: null, competencia: null, bloqueio: null });
  const qs = QUESTIONS.filter((q) => d.modo === 'completo' || q.rapido);
  const steps = qs.length + 2; // perguntas + comportamentos + ligações
  const [i, setI] = useState(0);
  const save = useSaveEntry(userId);
  const dirty = useRef(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>(existing ? 'saved' : 'idle');

  useEffect(() => {
    if (!dirty.current) return;
    const has = Object.values(d.respostas).some((v) => v?.trim()) || d.comportamentos.length > 0;
    if (!has) return;
    setStatus('saving');
    const t = setTimeout(() => save.mutate(d, { onSuccess: () => setStatus('saved'), onError: () => setStatus('error') }), 800);
    return () => clearTimeout(t);
  }, [d]); // eslint-disable-line react-hooks/exhaustive-deps

  const up = (p: Partial<EntryDraft>) => { dirty.current = true; setD((o) => ({ ...o, ...p })); };
  const q = qs[i];
  const proj = projects.find((p) => p.id === d.project_id);
  const projTasks = tasks.filter((t) => t.project_id === d.project_id);
  const last = i === steps - 1;

  return (
    <section className="psi-card mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-border p-1 text-sm" role="group" aria-label="Tipo de registro">
          {(['rapido', 'completo'] as const).map((m) => (
            <button key={m} type="button" onClick={() => { up({ modo: m }); setI(0); }} aria-pressed={d.modo === m}
              className={cn('rounded-full px-3 py-1 font-semibold', d.modo === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{m === 'rapido' ? 'Rápido' : 'Completo'}</button>
          ))}
        </div>
        <SaveIndicator status={status} />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{new Date(dia + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} · {i + 1} de {steps}</p>
      <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="psi-gradient-bg h-1.5 rounded-full transition-all" style={{ width: `${((i + 1) / steps) * 100}%` }} /></div>

      <div className="mt-6 min-h-[220px]">
        {q ? (
          <>
            <label htmlFor={`q-${q.id}`} className="text-2xl font-bold">{q.texto}</label>
            {q.opcional && <span className="ml-2 text-xs text-muted-foreground">opcional</span>}
            <p className="mt-2 text-sm text-muted-foreground">Exemplo: {q.exemplo}</p>
            {i === 0 && <p className="mt-2 text-sm text-primary">{WELCOME}</p>}
            <Textarea id={`q-${q.id}`} autoFocus value={d.respostas[q.id] ?? ''} onChange={(e) => up({ respostas: { ...d.respostas, [q.id]: e.target.value } })} className="mt-4 min-h-[120px]" />
          </>
        ) : i === qs.length ? (
          <>
            <h2 className="text-2xl font-bold">Como você se percebeu hoje?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Escolha o que acha que usou hoje. Não é um rótulo: amanhã pode ser diferente.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {BEHAVIORS.map((b) => {
                const on = d.comportamentos.includes(b);
                return <button key={b} type="button" aria-pressed={on} onClick={() => up({ comportamentos: on ? d.comportamentos.filter((x) => x !== b) : [...d.comportamentos, b] })}
                  className={cn('rounded-full border px-4 py-2 text-sm font-semibold', on ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{b}</button>;
              })}
            </div>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold">Isso tem a ver com…</h2>
            <p className="mt-2 text-sm text-muted-foreground">Tudo opcional. Ligar o dia ao seu projeto ajuda a enxergar padrões.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">Projeto<select value={d.project_id ?? ''} onChange={(e) => up({ project_id: e.target.value || null, action_id: null, indicador: null })} className={sel}><option value="">Nenhum</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
              <label className="text-sm font-semibold">Ação<select value={d.action_id ?? ''} onChange={(e) => up({ action_id: e.target.value || null })} className={sel}><option value="">Nenhuma</option>{projTasks.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></label>
              <label className="text-sm font-semibold">Meta<select value={d.meta ?? ''} onChange={(e) => up({ meta: e.target.value || null })} className={sel}><option value="">Nenhuma</option>{(proj?.planning.marcos ?? []).map((m) => <option key={m.id} value={m.titulo}>{m.titulo}</option>)}</select></label>
              <label className="text-sm font-semibold">Indicador<select value={d.indicador ?? ''} onChange={(e) => up({ indicador: e.target.value || null })} className={sel}><option value="">Nenhum</option>{(proj?.planning.indicadores ?? []).map((m) => <option key={m.id} value={m.nome}>{m.nome}</option>)}</select></label>
              <label className="text-sm font-semibold">Competência<select value={d.competencia ?? ''} onChange={(e) => up({ competencia: e.target.value || null })} className={sel}><option value="">Nenhuma</option>{COMPS.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}</select></label>
              <label className="text-sm font-semibold">Ponto de atenção<select value={d.bloqueio ?? ''} onChange={(e) => up({ bloqueio: e.target.value || null })} className={sel}><option value="">Nenhum</option>{BLOCKS.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}</select></label>
            </div>
          </>
        )}
      </div>

      <div className="mt-6 flex justify-between gap-2">
        <Button variant="ghost" onClick={() => (i === 0 ? onClose() : setI(i - 1))}><ArrowLeft className="mr-1 h-4 w-4" />{i === 0 ? 'Sair' : 'Voltar'}</Button>
        {last
          ? <Button onClick={() => save.mutate(d, { onSuccess: onClose })} disabled={save.isPending} className="psi-gradient-bg font-bold text-primary-foreground"><Check className="mr-1 h-4 w-4" />Concluir registro</Button>
          : <Button onClick={() => setI(i + 1)} className="psi-gradient-bg font-bold text-primary-foreground">{q && q.opcional && !d.respostas[q.id] ? 'Pular' : 'Continuar'}<ArrowRight className="ml-1 h-4 w-4" /></Button>}
      </div>
    </section>
  );
}
