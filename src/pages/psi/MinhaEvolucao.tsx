import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, CalendarCheck, Flame, Lightbulb, Plus, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { SignalsPanel } from '@/features/psi/inteligencia/SignalsPanel';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { useMapAnswers, useProjects } from '@/features/psi/projeto/api';
import { nextAction, projectProgress } from '@/features/psi/projeto/engine';
import { computeMap } from '@/features/psi/mapa/engine';
import { useAllTasks } from '@/features/psi/acoes/api';
import { checkSummary, todayISO } from '@/features/psi/acoes/engine';
import { PDCA } from '@/features/psi/acoes/content';
import { useEntries } from '@/features/psi/diario/api';
import { useIndicatorMutations, useIndicators, type Indicator } from '@/features/psi/evolucao/api';
import { consistency, fmtNum, indicatorStats, splitCycles } from '@/features/psi/evolucao/engine';
import { TEMPLATES } from '@/features/psi/evolucao/content';
import { IndicatorCard } from '@/features/psi/evolucao/IndicatorCard';
import { IndicatorForm, RecordForm } from '@/features/psi/evolucao/IndicatorForm';

const TABS = [{ id: 'pessoal', l: 'Eu' }, { id: 'projeto', l: 'Projeto' }, { id: 'indicadores', l: 'Indicadores' }, { id: 'ciclos', l: 'Ciclos' }, { id: 'sinais', l: 'Sinais' }] as const;
const fmtD = (d: string) => new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
const count = (xs: (string | null)[]) => Object.entries(xs.reduce<Record<string, number>>((a, x) => (x ? { ...a, [x]: (a[x] ?? 0) + 1 } : a), {})).sort((a, b) => b[1] - a[1]);

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Flame; label: string; value: string; hint: string }) {
  return (
    <div className="psi-card">
      <Icon className="h-5 w-5 text-primary" />
      <p className="mt-3 text-3xl font-extrabold tabular-nums">{value}</p>
      <p className="font-semibold">{label}</p>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}

export default function MinhaEvolucao() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('aba') ?? 'pessoal';
  const setP = (k: string, v: string) => setParams((prev) => { const n = new URLSearchParams(prev); v ? n.set(k, v) : n.delete(k); return n; }, { replace: true });
  const today = todayISO();

  const projects = useProjects(user?.id);
  const tasksQ = useAllTasks(user?.id);
  const entriesQ = useEntries(user?.id);
  const mapQ = useMapAnswers(user?.id);
  const indQ = useIndicators(user?.id);
  const im = useIndicatorMutations(user?.id ?? '');
  const [creating, setCreating] = useState(false);
  const [recording, setRecording] = useState<Indicator | null>(null);

  const ps = projects.data ?? [], tasks = tasksQ.data ?? [], entries = entriesQ.data ?? [];
  const inds = indQ.data?.indicators ?? [], recs = indQ.data?.records ?? [];
  const recsOf = (id: string) => recs.filter((r) => r.indicator_id === id);
  const projId = params.get('p') ?? ps[0]?.id ?? '';
  const proj = ps.find((p) => p.id === projId);

  const personal = useMemo(() => {
    const map = mapQ.data ? computeMap(mapQ.data) : null;
    const done = tasks.filter((t) => t.status === 'concluida' || t.status === 'parcial');
    const compUse = Object.fromEntries(count(done.map((t) => t.competencia)));
    const bloqueios = count([...done.map((t) => t.bloqueio), ...entries.map((e) => e.bloqueio)]);
    const comportamentos = count(entries.flatMap((e) => e.comportamentos));
    const cons = consistency([...entries.map((e) => e.dia), ...recs.map((r) => r.data)], today);
    const exec = checkSummary(tasks);
    const aprendizados = [...ps.flatMap((p) => (p.planning.aprendizados ?? []).map((a) => ({ data: a.data, texto: a.texto }))), ...entries.filter((e) => e.respostas.aprendi?.trim()).map((e) => ({ data: e.dia, texto: e.respostas.aprendi }))].sort((a, b) => b.data.localeCompare(a.data));
    const inicio = [...ps.map((p) => p.created_at), ...entries.map((e) => e.dia)].sort()[0];
    const conquistas = [
      { ok: !!map && map.answered === map.total, t: 'Mapa completo', d: 'Respondeu todo o Meu Mapa.' },
      { ok: ps.length > 0, t: 'Projeto criado', d: 'Definiu um objetivo claro.' },
      { ok: exec.concluidas >= 1, t: 'Primeira ação', d: 'Concluiu a primeira ação.' },
      { ok: exec.concluidas >= 10, t: '10 ações', d: 'Concluiu 10 ações.' },
      { ok: entries.length >= 7, t: '7 dias de diário', d: 'Registrou 7 dias.' },
      { ok: cons.porSemana >= 3, t: 'Ritmo constante', d: '3+ dias ativos por semana.' },
      { ok: inds.some((i) => indicatorStats(i, recsOf(i.id)).atingida), t: 'Meta batida', d: 'Um indicador chegou à meta.' },
      { ok: aprendizados.length >= 3, t: 'Aprendiz', d: 'Registrou 3 aprendizados.' },
    ];
    return { map, compUse, bloqueios, comportamentos, cons, exec, aprendizados, inicio, conquistas };
  }, [mapQ.data, tasks, entries, recs, ps, inds, today]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return (
    <div className="psi-card mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-bold">Entre para ver sua evolução</h1>
      <Button asChild size="lg" className="psi-gradient-bg mt-6 font-bold text-primary-foreground"><Link to="/auth">Entrar</Link></Button>
    </div>
  );
  const loading = projects.isLoading || tasksQ.isLoading || entriesQ.isLoading || indQ.isLoading;

  const pTasks = tasks.filter((t) => t.project_id === projId);
  const pS = checkSummary(pTasks);
  const late = pTasks.filter((t) => (t.status === 'nao_iniciada' || t.status === 'em_andamento') && t.prazo && t.prazo < today);
  const marcos = [...(proj?.planning.marcos ?? [])].sort((a, b) => a.data.localeCompare(b.data));
  const nextMarco = marcos.find((m) => !m.feito);
  const nextAct = nextAction(pTasks.filter((t) => t.status === 'nao_iniciada' || t.status === 'em_andamento'));
  const pInds = inds.filter((i) => i.project_id === projId);
  const daysLeft = proj?.deadline ? Math.ceil((new Date(proj.deadline + 'T12:00:00').getTime() - Date.now()) / 864e5) : null;
  const exemploOf = (i: Indicator) => TEMPLATES.find((t) => t.nome === i.nome)?.exemplo ?? `Coloque o valor de ${i.mede || i.nome} do período. Ex.: se a meta é ${fmtNum(i.meta, i.unidade)}, registre quanto chegou até agora.`;

  return (
    <>
      <PsiPageHeader eyebrow="Projeto de Sucesso Integrado" title="Minha Evolução" description="O que está evoluindo, o que está funcionando e quanto falta para sua meta." />
      <div role="tablist" className="mb-8 flex gap-2 overflow-x-auto">
        {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setP('aba', t.id === 'pessoal' ? '' : t.id)}
          className={cn('shrink-0 rounded-full border px-5 py-2 text-sm font-semibold', tab === t.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>{t.l}</button>)}
      </div>

      {tab === 'sinais' ? <SignalsPanel userId={user?.id} /> : loading ? <p className="text-muted-foreground">Carregando…</p> : tab === 'pessoal' ? (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Flame} label="Consistência" value={`${personal.cons.porSemana}`} hint="dias ativos por semana (últimas 4 semanas)" />
            <Stat icon={Target} label="Execução" value={`${personal.exec.taxa}%`} hint={`${personal.exec.concluidas} de ${personal.exec.planejadas} ações feitas`} />
            <Stat icon={Lightbulb} label="Aprendizados" value={`${personal.aprendizados.length}`} hint="registrados no diário e nos ciclos" />
            <Stat icon={CalendarCheck} label="Desde o início" value={personal.inicio ? fmtD(personal.inicio) : '—'} hint={`${entries.length} dias no diário · ${ps.length} projeto(s)`} />
          </div>

          <section className="psi-card">
            <h2 className="text-xl font-bold">Competências</h2>
            <p className="text-sm text-muted-foreground">A barra vem do seu Mapa. “Em prática” conta as ações concluídas que usaram a competência.</p>
            {!personal.map ? <p className="mt-4 text-sm">Responda o <Link to="/psi/mapa" className="text-primary underline">Meu Mapa</Link> para ver suas competências.</p> : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {personal.map.competencias.map((c) => {
                  const n = personal.compUse[c.label] ?? 0;
                  const tag = c.score >= 70 ? 'Desenvolvida' : n > 0 ? 'Em evolução' : 'A desenvolver';
                  return (
                    <li key={c.id}>
                      <div className="flex justify-between text-sm"><span className="font-semibold">{c.label}</span><span className={cn('text-xs', tag === 'Desenvolvida' ? 'text-primary' : tag === 'Em evolução' ? 'text-accent' : 'text-muted-foreground')}>{tag}{n ? ` · ${n} em prática` : ''}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-muted"><div className="psi-gradient-bg h-2 rounded-full" style={{ width: `${c.score}%` }} /></div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="psi-card">
              <h2 className="text-xl font-bold">Pontos de atenção trabalhados</h2>
              <p className="text-sm text-muted-foreground">Vezes que você ligou uma ação ou um dia do diário a eles.</p>
              {personal.bloqueios.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Ainda nenhum. Ao criar ações, indique o ponto de atenção que ela trabalha.</p> :
                <ul className="mt-3 space-y-1">{personal.bloqueios.map(([b, n]) => <li key={b} className="flex justify-between text-sm"><span>{b}</span><strong>{n}×</strong></li>)}</ul>}
            </section>
            <section className="psi-card">
              <h2 className="text-xl font-bold">Comportamentos que você percebeu</h2>
              <p className="text-sm text-muted-foreground">Do seu Diário de Bordo. Não é um rótulo.</p>
              {personal.comportamentos.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Registre seus dias para ver aqui.</p> :
                <div className="mt-3 flex flex-wrap gap-2">{personal.comportamentos.map(([b, n]) => <span key={b} className="rounded-full bg-muted px-3 py-1 text-sm">{b} <strong>{n}</strong></span>)}</div>}
            </section>
          </div>

          <section>
            <h2 className="mb-4 text-xl font-bold">Conquistas</h2>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {personal.conquistas.map((c) => (
                <li key={c.t} className={cn('psi-card text-center', !c.ok && 'opacity-40')}>
                  <Award className={cn('mx-auto h-7 w-7', c.ok ? 'text-primary' : 'text-muted-foreground')} />
                  <p className="mt-2 font-bold">{c.t}</p><p className="text-xs text-muted-foreground">{c.d}</p>
                </li>
              ))}
            </ul>
          </section>

          {personal.aprendizados.length > 0 && (
            <section className="psi-card">
              <h2 className="text-xl font-bold">Últimos aprendizados</h2>
              <ul className="mt-3 space-y-2">{personal.aprendizados.slice(0, 5).map((a, i) => <li key={i} className="text-sm"><span className="text-muted-foreground">{fmtD(a.data)} · </span>{a.texto}</li>)}</ul>
            </section>
          )}
        </div>
      ) : ps.length === 0 && tab !== 'indicadores' ? (
        <section className="psi-card text-center">
          <p className="text-xl font-bold">Crie seu projeto para acompanhar a evolução dele</p>
          <Button asChild className="psi-gradient-bg mt-4 font-bold text-primary-foreground"><Link to="/psi/projeto?novo=1">Criar meu projeto</Link></Button>
        </section>
      ) : tab === 'projeto' && proj ? (
        <div className="space-y-6">
          {ps.length > 1 && <select aria-label="Escolher projeto" value={projId} onChange={(e) => setP('p', e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">{ps.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>}
          <section className="psi-card">
            <p className="text-sm text-muted-foreground">{proj.objetivo}</p>
            <div className="mt-3 flex items-end justify-between"><h2 className="text-2xl font-bold">{proj.nome}</h2><p className="text-4xl font-extrabold text-primary">{projectProgress(pTasks, marcos)}%</p></div>
            <div className="mt-3 h-3 rounded-full bg-muted"><div className="psi-gradient-bg h-3 rounded-full" style={{ width: `${projectProgress(pTasks, marcos)}%` }} /></div>
            <p className="mt-2 text-sm text-muted-foreground">Progresso geral: metade pelas ações concluídas, metade pelos marcos alcançados.{daysLeft !== null && ` ${daysLeft >= 0 ? `Faltam ${daysLeft} dias para o prazo.` : `Prazo passou há ${-daysLeft} dias.`}`}</p>
          </section>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat icon={Target} label="Ações concluídas" value={`${pS.concluidas}/${pS.planejadas}`} hint={pS.parciais ? `${pS.parciais} feitas em parte` : 'planejado x realizado'} />
            <Stat icon={Flame} label="Atrasadas" value={`${late.length}`} hint={late.length ? 'vale reorganizar em Minhas Ações' : 'tudo em dia'} />
            <Stat icon={Award} label="Próxima etapa" value={nextMarco ? fmtD(nextMarco.data) : '✓'} hint={nextMarco?.titulo ?? 'todos os marcos alcançados'} />
          </div>
          {nextAct && <p className="psi-card"><span className="text-sm text-muted-foreground">Próxima ação: </span><strong>{nextAct.nome}</strong></p>}
          <section className="psi-card">
            <h2 className="text-xl font-bold">Cronograma</h2>
            <ol className="mt-4 space-y-3 border-l border-border pl-5">
              {marcos.map((m) => (
                <li key={m.id} className="relative">
                  <span className={cn('absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2', m.feito ? 'border-primary bg-primary' : m.data < today ? 'border-destructive' : 'border-border bg-background')} />
                  <p className={cn('font-semibold', m.feito && 'text-primary')}>{m.titulo}</p>
                  <p className="text-xs text-muted-foreground">{fmtD(m.data)} · {m.feito ? 'alcançado' : m.data < today ? 'data passou' : 'pendente'}</p>
                </li>
              ))}
              {proj.deadline && <li className="relative"><span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-accent" /><p className="font-semibold">Prazo final</p><p className="text-xs text-muted-foreground">{fmtD(proj.deadline)}</p></li>}
            </ol>
          </section>
          <section>
            <h2 className="mb-1 text-xl font-bold">Distância da meta</h2>
            <p className="mb-4 text-sm text-muted-foreground">Os indicadores ligados a este projeto.</p>
            {pInds.length === 0 ? <p className="psi-card text-sm text-muted-foreground">Nenhum indicador ligado. <button className="text-primary underline" onClick={() => setP('aba', 'indicadores')}>Criar indicador</button></p> : (
              <ul className="space-y-2">{pInds.map((i) => { const s = indicatorStats(i, recsOf(i.id)); return (
                <li key={i.id} className="psi-card flex items-center justify-between gap-3"><span className="font-semibold">{i.nome}</span><span className="text-sm">{s.atingida ? 'Meta alcançada' : `faltam ${fmtNum(s.falta, i.unidade)}`} · <strong className="text-primary">{s.progresso}%</strong></span></li>); })}</ul>
            )}
          </section>
          {proj.planning.resultados && <section className="psi-card"><h2 className="text-xl font-bold">Resultados</h2><p className="mt-2 whitespace-pre-wrap text-sm">{proj.planning.resultados}</p></section>}
        </div>
      ) : tab === 'indicadores' ? (
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-muted-foreground">Números que mostram se você está avançando. Escolha poucos, os que realmente importam.</p>
            <Button onClick={() => setCreating(true)} className="psi-gradient-bg font-bold text-primary-foreground"><Plus className="mr-1 h-4 w-4" />Novo indicador</Button>
          </div>
          {inds.length === 0 ? <p className="psi-card text-center text-muted-foreground">Você ainda não tem indicadores. Comece por um exemplo: faturamento, contatos, consistência ou conteúdo.</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              {inds.map((i) => <IndicatorCard key={i.id} ind={i} records={recsOf(i.id)} projectName={ps.find((p) => p.id === i.project_id)?.nome}
                onRecord={() => setRecording(i)} onRemove={() => { if (confirm(`Excluir o indicador “${i.nome}” e seu histórico?`)) im.remove.mutate(i.id); }} />)}
            </div>
          )}
        </div>
      ) : tab === 'ciclos' && proj ? (
        <div className="space-y-4">
          {ps.length > 1 && <select aria-label="Escolher projeto" value={projId} onChange={(e) => setP('p', e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">{ps.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>}
          <p className="text-muted-foreground">Cada vez que você registra um aprendizado em Minhas Ações, um ciclo se fecha e outro começa.</p>
          {splitCycles(pTasks, proj.planning.aprendizados ?? []).reverse().map((c) => {
            const s = checkSummary(c.tasks);
            return (
              <section key={c.numero} className={cn('psi-card', !c.fim && 'border-primary/50')}>
                <h2 className="text-lg font-bold">Ciclo {c.numero} {!c.fim ? <span className="text-sm text-primary">· atual</span> : <span className="text-sm text-muted-foreground">· fechado em {fmtD(c.fim)}</span>}</h2>
                <dl className="mt-3 grid gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-border p-3"><dt className="text-xs font-semibold text-primary">{PDCA[0].label}</dt><dd className="mt-1 text-sm">{s.planejadas} ações planejadas</dd></div>
                  <div className="rounded-xl border border-border p-3"><dt className="text-xs font-semibold text-primary">{PDCA[1].label}</dt><dd className="mt-1 text-sm">{s.concluidas} feitas{s.abertas ? `, ${s.abertas} em aberto` : ''}</dd></div>
                  <div className="rounded-xl border border-border p-3"><dt className="text-xs font-semibold text-primary">{PDCA[2].label}</dt><dd className="mt-1 text-sm">{s.taxa}% do planejado{s.naoRealizadas ? ` · ${s.naoRealizadas} não feitas` : ''}</dd></div>
                  <div className="rounded-xl border border-border p-3"><dt className="text-xs font-semibold text-primary">{PDCA[3].label}</dt><dd className="mt-1 text-sm">{c.aprendizado ?? 'Ainda sem aprendizado registrado'}</dd></div>
                </dl>
              </section>
            );
          })}
        </div>
      ) : null}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="theme-psi max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Novo indicador</DialogTitle></DialogHeader>
          <IndicatorForm projects={ps} saving={im.create.isPending} onSave={(n) => im.create.mutate(n, { onSuccess: () => { setCreating(false); toast({ title: 'Indicador criado' }); }, onError: () => toast({ title: 'Não foi possível criar', variant: 'destructive' }) })} />
        </DialogContent>
      </Dialog>
      <Dialog open={!!recording} onOpenChange={(o) => !o && setRecording(null)}>
        <DialogContent className="theme-psi">
          <DialogHeader><DialogTitle>Registrar resultado — {recording?.nome}</DialogTitle></DialogHeader>
          {recording && <RecordForm unidade={recording.unidade} exemplo={exemploOf(recording)} saving={im.record.isPending}
            onSave={(r) => im.record.mutate({ ...r, indicator_id: recording.id }, { onSuccess: () => { setRecording(null); toast({ title: 'Resultado registrado' }); }, onError: () => toast({ title: 'Não foi possível salvar', variant: 'destructive' }) })} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
