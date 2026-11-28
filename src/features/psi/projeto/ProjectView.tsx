import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, Check, ChevronDown, Flag, Plus, Target, Trash2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { PsiProgress } from '../components/PsiProgress';
import { PEST, PHASES } from './content';
import { nextAction, projectProgress, relatedToMap, smartCheck, sortActions, type Indicator, type Milestone, type Planning } from './engine';
import { ActionForm } from './ActionForm';
import { FieldHelp } from './FieldHelp';
import { useActionMutations, useActions, useMapAnswers, useSavePlanning, type Project } from './api';

const fmt = (d?: string | null) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : '—');
const uid = () => Math.random().toString(36).slice(2, 9);

function Section({ title, icon: Icon, children, open: initial = true }: { title: string; icon?: typeof Zap; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className="psi-card">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between text-left">
        <h2 className="flex items-center gap-2 text-xl font-bold">{Icon && <Icon className="h-5 w-5 text-primary" />}{title}</h2>
        <ChevronDown className={cn('h-5 w-5 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-5 animate-fade-in">{children}</div>}
    </section>
  );
}

export function ProjectView({ project, userId, onBack }: { project: Project; userId: string; onBack: () => void }) {
  const { data: actions = [] } = useActions(project.id);
  const { data: mapAnswers = null } = useMapAnswers(userId);
  const muts = useActionMutations(project.id, userId);
  const savePlanning = useSavePlanning(project.id);
  const [planning, setPlanning] = useState<Planning>(project.planning ?? {});
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const update = (fn: (p: Planning) => Planning) => setPlanning((prev) => {
    const next = fn(prev);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => savePlanning.mutate(next, { onSuccess: () => setSaved(true) }), 700);
    setSaved(false);
    return next;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const d = project.details ?? {};
  const marcos = planning.marcos ?? [];
  const indicadores = planning.indicadores ?? [];
  const progress = projectProgress(actions, marcos);
  const proxima = nextAction(actions);
  const related = useMemo(() => relatedToMap(d, mapAnswers), [d, mapAnswers]);
  const smart = smartCheck({ ...d, prazo: project.deadline ?? d.prazo });
  const diasRestantes = project.deadline ? Math.ceil((new Date(project.deadline + 'T12:00:00').getTime() - Date.now()) / 86400000) : null;

  const setMarco = (id: string, patch: Partial<Milestone>) => update((p) => ({ ...p, marcos: (p.marcos ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
  const setInd = (id: string, patch: Partial<Indicator>) => update((p) => ({ ...p, indicadores: (p.indicadores ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m)) }));

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Meus projetos</button>

      <header className="psi-card">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Meu projeto</p>
        <h1 className="mt-2 text-3xl md:text-4xl font-extrabold">{project.nome}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{project.objetivo}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div><p className="text-xs text-muted-foreground">Meta</p><p className="font-semibold">{d.resultado || '—'}</p></div>
          <div><p className="text-xs text-muted-foreground">Prazo</p><p className="font-semibold">{fmt(project.deadline)}{diasRestantes !== null && <span className="text-muted-foreground"> · {diasRestantes > 0 ? `faltam ${diasRestantes} dias` : 'prazo encerrado'}</span>}</p></div>
          <div><p className="text-xs text-muted-foreground">Como saberei</p><p className="font-semibold">{d.criterio || '—'}</p></div>
        </div>
        <div className="mt-6"><PsiProgress value={progress} label="Progresso do projeto" /></div>
        {savePlanning.isPending ? <p className="mt-2 text-xs text-muted-foreground">Salvando…</p> : saved && <p className="mt-2 text-xs text-muted-foreground">Salvo</p>}
      </header>

      <section className="psi-card border-primary/40">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary"><Zap className="h-4 w-4" />Próxima ação</p>
        {proxima ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-xl font-bold">{proxima.nome}</p><p className="text-sm text-muted-foreground">Até {fmt(proxima.prazo)} · {proxima.responsavel || 'Eu'}</p></div>
            <Button onClick={() => muts.toggle.mutate({ id: proxima.id, feita: true })} className="psi-gradient-bg font-bold text-primary-foreground"><Check className="mr-1 h-4 w-4" />Concluí</Button>
          </div>
        ) : (
          <div className="mt-3"><p className="text-lg">{actions.length ? "Todas as ações estão feitas. Qual é o próximo passo?" : "Crie sua primeira ação para dar o próximo passo."}</p>
            <Button onClick={() => setAdding(true)} className="psi-gradient-bg mt-3 font-bold text-primary-foreground"><Plus className="mr-1 h-4 w-4" />Criar ação</Button></div>
        )}
      </section>

      <Section title="Linha do tempo" icon={CalendarDays}>
        <ol className="relative space-y-6 border-l-2 border-border pl-6">
          {PHASES.map((ph) => (
            <li key={ph.id}>
              <span className={cn('absolute -left-[9px] h-4 w-4 rounded-full border-2', marcos.filter((m) => m.fase === ph.id).every((m) => m.feito) && marcos.some((m) => m.fase === ph.id) ? 'border-primary bg-primary' : 'border-border bg-background')} />
              <p className="font-bold">{ph.label} <span className="text-sm font-normal text-muted-foreground">— {ph.dica}</span></p>
              <ul className="mt-2 space-y-2">
                {marcos.filter((m) => m.fase === ph.id).map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-2">
                    <button type="button" aria-label={m.feito ? 'Desmarcar marco' : 'Marcar marco como alcançado'} onClick={() => setMarco(m.id, { feito: !m.feito })}
                      className={cn('grid h-6 w-6 place-items-center rounded-md border', m.feito ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>{m.feito && <Check className="h-4 w-4" />}</button>
                    <Input value={m.titulo} onChange={(e) => setMarco(m.id, { titulo: e.target.value })} aria-label="Marco" className={cn('h-9 flex-1 min-w-40', m.feito && 'line-through text-muted-foreground')} />
                    <Input type="date" value={m.data} onChange={(e) => setMarco(m.id, { data: e.target.value })} aria-label="Data do marco" className="h-9 w-40" />
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => update((p) => ({ ...p, marcos: [...(p.marcos ?? []), { id: uid(), fase: ph.id, titulo: 'Novo marco', data: project.deadline ?? '', feito: false }] }))}
                className="mt-2 text-xs font-semibold text-primary">+ Adicionar marco</button>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Plano de ação" icon={Flag}>
        <ul className="space-y-3">
          {sortActions(actions).map((a) => (
            <li key={a.id} className="flex items-start gap-3 rounded-xl border border-border p-4">
              <button type="button" aria-label={a.feita ? 'Marcar como pendente' : 'Marcar como feita'} onClick={() => muts.toggle.mutate({ id: a.id, feita: !a.feita })}
                className={cn('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border', a.feita ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>{a.feita && <Check className="h-4 w-4" />}</button>
              <div className="min-w-0 flex-1">
                <p className={cn('font-semibold', a.feita && 'line-through text-muted-foreground')}>{a.nome}</p>
                {a.descricao && <p className="text-sm text-muted-foreground">{a.descricao}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  <span className={cn('rounded-full px-2.5 py-1 font-semibold', a.prioridade === 'alta' ? 'bg-psi-orange/15 text-psi-orange' : 'bg-muted text-muted-foreground')}>Prioridade {a.prioridade === 'media' ? 'média' : a.prioridade}</span>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">{a.responsavel || 'Eu'} · até {fmt(a.prazo)}</span>
                  {a.competencia && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary">{a.competencia}</span>}
                  {a.indicador && <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">📊 {a.indicador}</span>}
                </div>
              </div>
              <button type="button" aria-label="Excluir ação" onClick={() => muts.remove.mutate(a.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
        <Button variant="outline" onClick={() => setAdding(true)} className="mt-4 w-full"><Plus className="mr-1 h-4 w-4" />Nova ação</Button>
      </Section>

      <Section title="Indicadores" icon={Target}>
        <p className="mb-4 text-sm text-muted-foreground">Números que mostram se você está avançando. Ex.: “Contatos feitos na semana — 12 de 25”.</p>
        <div className="space-y-4">
          {indicadores.map((i) => (
            <div key={i.id} className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap gap-2">
                <Input value={i.nome} onChange={(e) => setInd(i.id, { nome: e.target.value })} aria-label="Nome do indicador" className="h-9 flex-1 min-w-40" />
                <Input type="number" value={i.atual} onChange={(e) => setInd(i.id, { atual: Number(e.target.value) })} aria-label="Valor atual" className="h-9 w-24" />
                <span className="self-center text-sm text-muted-foreground">de</span>
                <Input type="number" value={i.meta} onChange={(e) => setInd(i.id, { meta: Number(e.target.value) })} aria-label="Meta" className="h-9 w-24" />
              </div>
              <div className="mt-3"><PsiProgress value={i.meta ? Math.round((i.atual / i.meta) * 100) : 0} /></div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => update((p) => ({ ...p, indicadores: [...(p.indicadores ?? []), { id: uid(), nome: 'Novo indicador', atual: 0, meta: 10 }] }))}
          className="mt-3 text-sm font-semibold text-primary">+ Adicionar indicador</button>
      </Section>

      <Section title="Competências e pontos de atenção" open={false}>
        <p className="mb-3 text-sm text-muted-foreground">{related.fromMap ? 'Cruzando este projeto com o seu Meu Mapa.' : 'Complete o Meu Mapa para ver isto personalizado.'}</p>
        <p className="font-semibold">Competências que este projeto pede</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {related.competencias.map((c) => <li key={c.id} className="rounded-full border border-border px-3 py-1.5 text-sm">{c.label}{c.score !== undefined && <span className="text-muted-foreground"> · {c.score}</span>}</li>)}
        </ul>
        <p className="mt-5 font-semibold">Possíveis pontos de atenção</p>
        <ul className="mt-2 space-y-1 text-sm">
          {related.atencao.length ? related.atencao.map((a) => <li key={a}>• {a}</li>) : <li className="text-muted-foreground">Nada em destaque por enquanto.</li>}
        </ul>
      </Section>

      <Section title="Seu objetivo está claro?" open={false}>
        <ul className="space-y-2">{smart.map((c) => <li key={c.id} className="flex items-center gap-2 text-sm">{c.ok ? <Check className="h-4 w-4 text-primary" /> : <span className="h-4 w-4 rounded-full border border-psi-orange" />}<span className={cn(!c.ok && 'text-muted-foreground')}>{c.label}</span></li>)}</ul>
      </Section>

      <Section title="Cenário do projeto" open={false}>
        <p className="mb-4 text-sm text-muted-foreground">O que está a seu favor e contra, dentro e fora de você.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { t: 'A seu favor', items: [d.recursos, ...related.competencias.filter((c) => (c.score ?? 0) >= 65).map((c) => c.label)] },
            { t: 'Pode atrapalhar', items: [d.dificuldades, ...related.atencao] },
            { t: 'Oportunidades lá fora', items: PEST.map((p) => planning.pest?.[p.id]).filter(Boolean) },
            { t: 'O que já aprendeu', items: [d.tentou] },
          ].map((q) => (
            <div key={q.t} className="rounded-xl border border-border p-4">
              <p className="font-bold">{q.t}</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">{q.items.filter(Boolean).length ? q.items.filter(Boolean).map((x, i) => <li key={i}>• {x}</li>) : <li>—</li>}</ul>
            </div>
          ))}
        </div>
        <p className="mt-6 font-semibold">O que está acontecendo lá fora</p>
        <div className="mt-3 space-y-4">
          {PEST.map((p) => (
            <div key={p.id}>
              <label htmlFor={`pest-${p.id}`} className="text-sm font-semibold">{p.label}</label>
              <FieldHelp f={{ oque: p.pergunta, porque: 'O mundo ao redor também influencia o resultado.', bom: p.exemplo }} />
              <Textarea id={`pest-${p.id}`} value={planning.pest?.[p.id] ?? ''} onChange={(e) => update((pl) => ({ ...pl, pest: { ...pl.pest, [p.id]: e.target.value } }))} className="mt-2" />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Resultados" open={false}>
        <FieldHelp f={{ oque: 'Anote os resultados que já apareceram, mesmo os pequenos.', porque: 'Ver o que já conquistou dá energia para continuar.', bom: 'Fechei 3 clientes novos e o faturamento subiu para R$ 34.000.' }} />
        <Textarea aria-label="Resultados" value={planning.resultados ?? ''} onChange={(e) => update((p) => ({ ...p, resultados: e.target.value }))} className="mt-3 min-h-24" />
      </Section>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="theme-psi max-h-[90vh] overflow-y-auto bg-background text-foreground">
          <DialogHeader><DialogTitle>Nova ação</DialogTitle></DialogHeader>
          <ActionForm indicadores={indicadores.map((i) => i.nome)} suggested={related.competencias.map((c) => c.label)} saving={muts.create.isPending}
            onSave={(a) => muts.create.mutate(a, { onSuccess: () => setAdding(false) })} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
