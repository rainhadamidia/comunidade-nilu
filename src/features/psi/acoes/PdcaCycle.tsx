import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Project } from '../projeto/api';
import type { Task } from './api';
import { PDCA } from './content';
import { checkSummary, pdcaPhase } from './engine';
import { useSaveLearning } from './api';

/** Ciclo do projeto ligado às suas ações: mostra a fase atual e o que fazer nela. */
export function PdcaCycle({ project, tasks }: { project: Project; tasks: Task[] }) {
  const phase = pdcaPhase(tasks);
  const s = checkSummary(tasks);
  const save = useSaveLearning();
  const [txt, setTxt] = useState('');
  const idx = PDCA.findIndex((p) => p.id === phase);
  const learnings = project.planning.aprendizados ?? [];

  return (
    <section className="psi-card" aria-label={`Ciclo do projeto ${project.nome}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold">{project.nome}</h3>
        <p className="text-sm text-muted-foreground">Fase atual: <strong className="text-primary">{PDCA[idx].label}</strong></p>
      </div>
      <ol className="mt-4 grid grid-cols-4 gap-2">
        {PDCA.map((p, i) => (
          <li key={p.id} className={cn('rounded-xl border p-2 text-center text-xs font-semibold sm:text-sm', i === idx ? 'border-primary bg-primary/15 text-primary' : i < idx ? 'border-primary/40 text-foreground' : 'border-border text-muted-foreground')}>
            <span className="block text-[10px] opacity-70">{i + 1}</span>{p.label}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-muted-foreground">{PDCA[idx].texto}</p>
      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl border border-border p-3">
          <p className="font-semibold">Plano</p>
          <p className="mt-1 text-muted-foreground">{project.objetivo}</p>
          {project.deadline && <p className="mt-1">Prazo: {new Date(project.deadline + 'T12:00:00').toLocaleDateString('pt-BR')}</p>}
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="font-semibold">Planejado x realizado</p>
          <p className="mt-1">{s.concluidas} de {s.planejadas} concluídas{s.parciais ? `, ${s.parciais} em parte` : ''}{s.naoRealizadas ? `, ${s.naoRealizadas} não realizadas` : ''}.</p>
          <div className="mt-2 h-2 rounded-full bg-muted"><div className="psi-gradient-bg h-2 rounded-full" style={{ width: `${s.taxa}%` }} /></div>
          <p className="mt-1 text-xs text-muted-foreground">{s.taxa}% do planejado</p>
        </div>
      </div>
      {(phase === 'act' || phase === 'check') && (
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (!txt.trim()) return; save.mutate({ projectId: project.id, planning: project.planning, texto: txt.trim() }, { onSuccess: () => setTxt('') }); }}>
          <label htmlFor={`learn-${project.id}`} className="font-semibold">O que você aprendeu e o que vai mudar?</label>
          <p className="text-sm text-muted-foreground">Ex.: “Ligar logo cedo funciona melhor. Vou reagendar as ações atrasadas para as manhãs.”</p>
          <Textarea id={`learn-${project.id}`} value={txt} onChange={(e) => setTxt(e.target.value)} className="mt-2" />
          <Button type="submit" variant="outline" disabled={!txt.trim() || save.isPending} className="mt-2">Registrar aprendizado</Button>
        </form>
      )}
      {learnings.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm">
          {learnings.slice(-3).reverse().map((l) => <li key={l.data} className="text-muted-foreground">• {l.texto}</li>)}
        </ul>
      )}
    </section>
  );
}
