import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Play, Plus, UserRound, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { useProjects } from '@/features/psi/projeto/api';
import { useAllTasks, useTaskMutations, type Task } from '@/features/psi/acoes/api';
import { STATUS, VIEWS, type ActionStatus, type ViewId } from '@/features/psi/acoes/content';
import { isOpen, todayISO, viewsFor } from '@/features/psi/acoes/engine';
import { TaskForm } from '@/features/psi/acoes/TaskForm';
import { OutcomeForm } from '@/features/psi/acoes/OutcomeForm';
import { PdcaCycle } from '@/features/psi/acoes/PdcaCycle';

const fmt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
const selCls = 'h-10 rounded-md border border-input bg-background px-3 text-sm';

export default function MinhasAcoes() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const view = (params.get('v') as ViewId) || 'hoje';
  const fProj = params.get('projeto') ?? '';
  const fPrio = params.get('prioridade') ?? '';
  const fStatus = params.get('status') ?? '';
  const setParam = (k: string, v: string) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); setParams(n, { replace: true }); };

  const projects = useProjects(user?.id);
  const tasks = useAllTasks(user?.id);
  const { toast } = useToast();
  const m = useTaskMutations(user?.id ?? '');
  const [creating, setCreating] = useState(false);
  const [outcome, setOutcome] = useState<{ task: Task; mode: 'resultado' | 'nao_feita' } | null>(null);
  const today = todayISO();

  const all = tasks.data ?? [];
  const filtered = useMemo(() => all.filter((t) => (!fProj || t.project_id === fProj) && (!fPrio || t.prioridade === fPrio) && (!fStatus || t.status === fStatus)), [all, fProj, fPrio, fStatus]);
  const counts = useMemo(() => { const c: Record<string, number> = {}; filtered.forEach((t) => viewsFor(t, today).forEach((v) => { c[v] = (c[v] ?? 0) + 1; })); return c; }, [filtered, today]);
  const list = filtered.filter((t) => viewsFor(t, today).includes(view));
  const projName = (id: string) => projects.data?.find((p) => p.id === id)?.nome ?? '';

  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return todayISO(d); });

  if (!user) return (
    <div className="psi-card mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-bold">Entre para ver suas ações</h1>
      <Button asChild size="lg" className="psi-gradient-bg mt-6 font-bold text-primary-foreground"><Link to="/auth">Entrar</Link></Button>
    </div>
  );

  const save = (id: string, patch: Partial<Task>, msg?: string) => m.update.mutate({ id, ...patch }, {
    onSuccess: () => { setOutcome(null); if (msg) toast({ title: msg }); },
    onError: () => toast({ title: 'Não foi possível salvar', variant: 'destructive' }),
  });

  const noProjects = !projects.isLoading && (projects.data?.length ?? 0) === 0;

  return (
    <>
      <PsiPageHeader eyebrow="Projeto de Sucesso Integrado" title="Minhas Ações" description="O que fazer hoje para avançar no seu projeto — e o que ajustar quando algo não sai como planejado."
        action={!noProjects && <Button onClick={() => setCreating(true)} className="psi-gradient-bg font-bold text-primary-foreground"><Plus className="mr-1 h-4 w-4" />Nova ação</Button>} />

      {noProjects ? (
        <section className="psi-card text-center">
          <h2 className="text-2xl font-bold">Primeiro, crie seu projeto</h2>
          <p className="mt-2 text-muted-foreground">As ações sempre servem a um objetivo.</p>
          <Button asChild size="lg" className="psi-gradient-bg mt-6 font-bold text-primary-foreground"><Link to="/psi/projeto?novo=1">Criar meu projeto</Link></Button>
        </section>
      ) : (
        <div className="space-y-8">
          <section aria-label="Próximos 7 dias" className="grid grid-cols-7 gap-1.5">
            {week.map((d) => {
              const n = all.filter((t) => isOpen(t.status) && t.prazo === d).length;
              const dt = new Date(d + 'T12:00:00');
              return (
                <div key={d} className={cn('rounded-xl border p-2 text-center', d === today ? 'border-primary bg-primary/10' : 'border-border')}>
                  <p className="text-[11px] uppercase text-muted-foreground">{dt.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</p>
                  <p className="text-lg font-bold">{dt.getDate()}</p>
                  <p className={cn('text-[11px]', n ? 'text-primary font-semibold' : 'text-muted-foreground')}>{n ? `${n} ${n > 1 ? 'ações' : 'ação'}` : '—'}</p>
                </div>
              );
            })}
          </section>

          <div className="flex flex-wrap gap-2">
            <select aria-label="Filtrar por projeto" value={fProj} onChange={(e) => setParam('projeto', e.target.value)} className={selCls}>
              <option value="">Todos os projetos</option>{projects.data?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
            <select aria-label="Filtrar por prioridade" value={fPrio} onChange={(e) => setParam('prioridade', e.target.value)} className={selCls}>
              <option value="">Qualquer prioridade</option><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option>
            </select>
            <select aria-label="Filtrar por status" value={fStatus} onChange={(e) => setParam('status', e.target.value)} className={selCls}>
              <option value="">Qualquer status</option>{(Object.keys(STATUS) as ActionStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
            </select>
          </div>

          <div role="tablist" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {VIEWS.map((v) => (
              <button key={v.id} role="tab" aria-selected={view === v.id} onClick={() => setParam('v', v.id === 'hoje' ? '' : v.id)}
                className={cn('shrink-0 rounded-full border px-4 py-2 text-sm font-semibold', view === v.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>
                {v.label} <span className="opacity-70">{counts[v.id] ?? 0}</span>
              </button>
            ))}
          </div>

          {tasks.isLoading ? <p className="text-muted-foreground">Carregando…</p> : tasks.isError ? <p className="text-destructive">Não foi possível carregar suas ações.</p> : list.length === 0 ? (
            <p className="psi-card text-center text-muted-foreground">{view === 'hoje' ? 'Nada marcado para hoje. Que tal olhar as próximas ações?' : 'Nenhuma ação aqui.'}</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {list.map((t) => {
                const late = isOpen(t.status) && t.prazo && t.prazo < today;
                return (
                  <li key={t.id} className={cn('psi-card flex flex-col gap-3', late && 'border-destructive/50')}>
                    <div className="flex items-start gap-3">
                      <button aria-label={`Concluir ${t.nome}`} disabled={!isOpen(t.status)} onClick={() => save(t.id, { status: 'concluida' }, 'Ação concluída. Mais um passo!')}
                        className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2', t.status === 'concluida' ? 'border-primary bg-primary text-primary-foreground' : 'border-primary/60 hover:bg-primary/15')}>
                        {t.status === 'concluida' && <Check className="h-4 w-4" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold leading-snug">{t.nome}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{projName(t.project_id)}{t.responsavel ? ` · ${t.responsavel}` : ''}</p>
                      </div>
                      <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold', STATUS[t.status].tone)}>{STATUS[t.status].label}</span>
                    </div>
                    {t.descricao && <p className="text-sm text-muted-foreground">{t.descricao}</p>}
                    {t.orientacao && <p className="text-sm"><span className="text-muted-foreground">Orientação do mentor:</span> {t.orientacao}</p>}
                    {t.resultado_esperado && <p className="text-sm"><span className="text-muted-foreground">Resultado esperado:</span> {t.resultado_esperado}</p>}
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {t.prazo && <span className={cn('rounded-full bg-muted px-2 py-0.5', late && 'text-destructive font-semibold')}>{late ? 'Atrasada · ' : 'Até '}{fmt(t.prazo)}</span>}
                      <span className="rounded-full bg-muted px-2 py-0.5">Prioridade {t.prioridade === 'media' ? 'média' : t.prioridade}</span>
                      {t.competencia && <span className="rounded-full bg-muted px-2 py-0.5">{t.competencia}</span>}
                      {t.bloqueio && <span className="rounded-full bg-muted px-2 py-0.5">Atenção: {t.bloqueio}</span>}
                      {t.indicador && <span className="rounded-full bg-muted px-2 py-0.5">{t.indicador}</span>}
                      {t.origem === 'mentor' && <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5 text-accent"><UserRound className="h-3 w-3" />Do mentor</span>}
                    </div>
                    {(t.resultado || t.motivo_nao || t.comentario) && (
                      <p className="text-sm">{t.resultado && <>Resultado: <strong>{t.resultado}</strong>. </>}{t.motivo_nao && <>Motivo: {t.motivo_nao}. </>}{t.comentario}</p>
                    )}
                    <div className="mt-auto flex flex-wrap gap-2">
                      {t.status === 'nao_iniciada' && <Button size="sm" variant="outline" onClick={() => save(t.id, { status: 'em_andamento' })}><Play className="mr-1 h-3.5 w-3.5" />Começar</Button>}
                      {isOpen(t.status) && <Button size="sm" variant="outline" onClick={() => setOutcome({ task: t, mode: 'resultado' })}>Registrar resultado</Button>}
                      {(isOpen(t.status) || t.status === 'bloqueada') && <Button size="sm" variant="ghost" onClick={() => setOutcome({ task: t, mode: 'nao_feita' })}><X className="mr-1 h-3.5 w-3.5" />Não deu certo</Button>}
                      {!isOpen(t.status) && <Button size="sm" variant="ghost" onClick={() => save(t.id, { status: 'nao_iniciada', motivo_nao: null })}>Retomar</Button>}
                      {!isOpen(t.status) && t.status !== 'bloqueada' && <Button size="sm" variant="ghost" onClick={() => setOutcome({ task: t, mode: 'resultado' })}>Editar resultado</Button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <section>
            <h2 className="mb-1 text-2xl font-bold">Ciclo do projeto</h2>
            <p className="mb-4 text-muted-foreground">Planejar, executar, verificar e ajustar — a fase muda conforme suas ações avançam.</p>
            <div className="grid gap-4 lg:grid-cols-2">
              {(projects.data ?? []).filter((p) => !fProj || p.id === fProj).map((p) => <PdcaCycle key={p.id} project={p} tasks={all.filter((t) => t.project_id === p.id)} />)}
            </div>
          </section>
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="theme-psi max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Nova ação</DialogTitle></DialogHeader>
          {projects.data && <TaskForm projects={projects.data} defaultProject={fProj || undefined} saving={m.create.isPending}
            onSave={(t) => m.create.mutate(t, { onSuccess: () => { setCreating(false); toast({ title: 'Ação criada' }); }, onError: () => toast({ title: 'Não foi possível criar', variant: 'destructive' }) })} />}
        </DialogContent>
      </Dialog>
      <Dialog open={!!outcome} onOpenChange={(o) => !o && setOutcome(null)}>
        <DialogContent className="theme-psi max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{outcome?.mode === 'nao_feita' ? 'O que aconteceu?' : 'Como foi?'}</DialogTitle></DialogHeader>
          {outcome && <OutcomeForm task={outcome.task} mode={outcome.mode} saving={m.update.isPending} onSave={(p) => save(outcome.task.id, p, 'Registro salvo')} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
