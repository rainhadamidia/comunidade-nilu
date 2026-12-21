import { useMemo } from 'react';
import { CheckCircle2, Circle, Eye } from 'lucide-react';
import { PsiProgress } from '@/features/psi/components/PsiProgress';
import { PDCA, STATUS as TASK_STATUS, type ActionStatus } from '@/features/psi/acoes/content';
import { useAllTasks, type Task } from '@/features/psi/acoes/api';
import { pdcaPhase } from '@/features/psi/acoes/engine';
import { buildDashboard } from '@/features/psi/dashboard/summary';
import { useEntries } from '@/features/psi/diario/api';
import { QUESTIONS as JQ } from '@/features/psi/diario/content';
import { useIndicators } from '@/features/psi/evolucao/api';
import { fmtNum, indicatorStats } from '@/features/psi/evolucao/engine';
import { SignalsPanel } from '@/features/psi/inteligencia/SignalsPanel';
import { STORY_PROMPTS } from '@/features/psi/mapa/content';
import { computeMap } from '@/features/psi/mapa/engine';
import { useMentorMap } from '@/features/psi/mentor/api';
import { Section, Stat, fmtDate } from '@/features/psi/mentor/ui';
import { useProjects, type Project } from '@/features/psi/projeto/api';
import { FIELDS, PEST, PHASES } from '@/features/psi/projeto/content';
import { projectProgress } from '@/features/psi/projeto/engine';
import { cn } from '@/lib/utils';
import { TIMELINE_LIMIT, fetchActivities, useMentoria, useTimeline, useUsageSessions, type MirrorSession } from './api';
import { EVENT_GROUPS, SITUATION_LABEL, TIPO_LABEL, dayInSaoPaulo, fmtDuration, groupByDay, taskSituation } from './engine';
import { CsvButton, activitiesCsv, fmtDateTime, fmtDay } from './ui';

const Loading = () => <p className="text-muted-foreground">Carregando…</p>;
const Failed = () => <p className="psi-card text-destructive">Não foi possível carregar. Atualize a página.</p>;
const Empty = ({ children }: { children: string }) => <p className="psi-card text-muted-foreground">{children}</p>;
const List = ({ items, empty = '—' }: { items: (string | null | undefined | false)[]; empty?: string }) => {
  const v = items.filter(Boolean) as string[];
  return v.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{v.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="text-sm text-muted-foreground">{empty}</p>;
};
const Field = ({ label, value }: { label: string; value?: string | null }) => value ? <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-0.5 whitespace-pre-line text-sm">{value}</p></div> : null;
const PROJECT_STATUS: Record<string, string> = { active: 'Ativo', completed: 'Concluído', abandoned: 'Encerrado' };

export function MirrorBanner({ nome }: { nome: string }) {
  return (
    <p className="mb-6 flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-4 py-3 text-sm">
      <Eye className="h-4 w-4 shrink-0 text-primary" />Espelho do ambiente de <strong>{nome}</strong>: somente leitura. Nada aqui altera a conta do usuário.
    </p>
  );
}

/** Mesmo cálculo do painel do participante, sem os botões de ação. */
export function PainelTab({ userId }: { userId: string }) {
  const projects = useProjects(userId), tasks = useAllTasks(userId), inds = useIndicators(userId), entries = useEntries(userId), mapa = useMentorMap(userId), ment = useMentoria(userId);
  const all = [projects, tasks, inds, entries, mapa, ment];
  const today = dayInSaoPaulo(new Date());
  if (all.some((q) => q.isLoading)) return <Loading />;
  if (all.some((q) => q.error)) return <Failed />;
  const d = buildDashboard({ mapaConcluido: !!mapa.data?.completed_at, projects: projects.data ?? [], tasks: tasks.data ?? [], indicators: inds.data?.indicators ?? [], records: inds.data?.records ?? [], entries: entries.data ?? [], today });
  const passo = { mapa: 'Começar pelo Meu Mapa', projeto: 'Criar o projeto', acoes: 'Definir as primeiras ações' }[d.passo ?? ''] ?? d.proxima?.nome;
  const max = Math.max(1, ...d.semanas);
  const agora = new Date().toISOString();
  const prox = (ment.data?.sessions ?? []).map((s) => s.proxima_sessao).filter((x): x is string => !!x && x >= agora).sort()[0];
  const resumo = (r: Record<string, string>) => r.aprendi || r.aconteceu || r.fiz || r.proximo || Object.values(r).find(Boolean) || '';
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Projeto principal">
          {d.projeto ? <>
            {d.dia && <p className="text-sm font-semibold text-primary">Dia {d.dia.atual} de {d.dia.total}</p>}
            <p className="text-2xl font-bold">{d.projeto.nome}</p><p className="mt-1 text-muted-foreground">{d.projeto.objetivo}</p>
            <div className="mt-4"><PsiProgress value={d.progresso} label="Progresso do projeto" /></div>
          </> : <p className="text-muted-foreground">Ainda não criou um projeto.</p>}
        </Section>
        <Section title="Próximo passo mostrado ao usuário">
          <p className="text-xl font-bold">{passo ?? 'Nenhuma ação aberta'}</p>
          {!d.passo && d.proxima?.prazo && <p className="mt-2 text-sm text-accent">Prazo: {fmtDay(d.proxima.prazo)}</p>}
        </Section>
      </div>
      <Section title="Hoje">
        {d.hoje.length ? <ul className="space-y-2">{d.hoje.map((t) => (
          <li key={t.id} className="flex items-start gap-3">{t.feita ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}
            <span>{t.nome}{t.prazo && t.prazo < today && <span className="ml-2 text-sm text-accent">atrasada</span>}</span></li>
        ))}</ul> : <p className="text-muted-foreground">Nenhuma ação para hoje.</p>}
      </Section>
      {d.inds.length > 0 && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.inds.map((i) => (
        <div key={i.id} className="psi-card"><p className="text-sm text-muted-foreground">{i.nome}</p><p className="mt-2 text-2xl font-extrabold">{fmtNum(i.atual, i.unidade)}</p>
          <p className="text-sm text-muted-foreground">meta {fmtNum(i.meta, i.unidade)}</p><div className="mt-4"><PsiProgress value={i.progresso} /></div></div>
      ))}</div>}
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Último registro no diário">
          {d.ultimo ? <><p className="text-sm text-muted-foreground">{fmtDay(d.ultimo.dia)}</p>{resumo(d.ultimo.respostas) && <p className="mt-2 italic">“{resumo(d.ultimo.respostas)}”</p>}</> : <p className="text-muted-foreground">Nenhum dia registrado.</p>}
        </Section>
        <Section title="Constância no diário (6 semanas)">
          <div className="flex h-24 items-end gap-2">{d.semanas.map((v, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center gap-1"><div className="flex w-full flex-1 items-end"><div className={cn('w-full rounded-md', i === 5 ? 'psi-gradient-bg' : 'bg-muted-foreground/30')} style={{ height: `${Math.max(4, (v / max) * 100)}%` }} /></div><span className="text-xs text-muted-foreground">{v}</span></div>
          ))}</div>
          <p className="mt-3 text-sm text-muted-foreground">Dias com registro por semana; a última barra é a semana atual. Sequência atual: {d.sequencia} {d.sequencia === 1 ? 'dia' : 'dias'}.</p>
        </Section>
        <Section title="Conquistas">
          {d.conquistas.length ? <ul className="flex flex-wrap gap-2">{d.conquistas.map((c) => <li key={c.titulo} className="rounded-full border border-border bg-muted px-4 py-2 text-sm font-medium">{c.emoji} {c.titulo}</li>)}</ul> : <p className="text-muted-foreground">Nenhuma conquista ainda.</p>}
        </Section>
        <Section title="Próxima sessão com mentor"><p className="text-lg font-bold">{prox ? fmtDateTime(prox) : 'Nenhuma agendada'}</p></Section>
      </div>
    </div>
  );
}

export function MapaTab({ userId }: { userId: string }) {
  const { data, isLoading, error } = useMentorMap(userId);
  const r = useMemo(() => computeMap(data?.answers ?? {}), [data]);
  if (isLoading) return <Loading />;
  if (error) return <Failed />;
  if (!data || !r.answered) return <Empty>Este usuário ainda não respondeu o Meu Mapa.</Empty>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title={`Respostas (${r.answered}/${r.total})`}><PsiProgress value={Math.round((r.answered / r.total) * 100)} label="Mapa respondido" /><p className="mt-3 text-sm text-muted-foreground">{data.completed_at ? `Concluído em ${fmtDateTime(data.completed_at)}` : 'Ainda em andamento'}</p></Section>
      <Section title="Resumo"><List items={[r.resumo.forca && `Força: ${r.resumo.forca.label}`, r.resumo.atencao && `Atenção: ${r.resumo.atencao.label}`, r.resumo.prioridade && `Prioridade: ${r.resumo.prioridade.label}`, r.resumo.proximaAcao && `Próxima ação: ${r.resumo.proximaAcao}`]} /></Section>
      <Section title="Competências">{r.competencias.map((c) => <div key={c.id} className="mb-2"><PsiProgress value={c.score} label={c.label} /></div>)}</Section>
      <Section title="Bloqueios">{r.bloqueios.map((c) => <div key={c.id} className="mb-2"><PsiProgress value={c.score} label={c.label} /></div>)}</Section>
      <Section title="Forças, fraquezas, oportunidades e ameaças" className="lg:col-span-2">
        <div className="grid gap-4 md:grid-cols-4">{([['Forças', r.swot.forcas], ['Fraquezas', r.swot.fraquezas], ['Oportunidades', r.swot.oportunidades], ['Ameaças', r.swot.ameacas]] as const).map(([t, v]) => <div key={t}><p className="mb-1 font-semibold">{t}</p><List items={v} /></div>)}</div>
      </Section>
      <Section title="Prioridades"><ol className="space-y-1 text-sm">{r.gut.slice(0, 5).map((g) => <li key={g.id}><strong>{g.label}</strong> — {g.total} pontos</li>)}</ol></Section>
      <Section title="Pontos cegos e retorno do usuário">
        <List items={r.pontosCegos} empty="Nenhum ponto cego identificado." />
        <div className="mt-3"><List items={Object.entries(data.feedback ?? {}).map(([k, f]) => `${k}: ${f.status === 'confirmo' ? 'faz sentido' : f.status === 'discordo' ? 'não concorda' : 'sem resposta'}${f.contexto ? ` — ${f.contexto}` : ''}`)} empty="" /></div>
      </Section>
      <Section title="Minha História" className="lg:col-span-2">
        <div className="space-y-4">{STORY_PROMPTS.map((s) => <div key={s.id}><p className="font-semibold">{s.titulo}</p><p className="whitespace-pre-line text-sm text-muted-foreground">{data.story?.[s.id] || '—'}</p></div>)}</div>
      </Section>
    </div>
  );
}

function ProjectCard({ p, tasks }: { p: Project; tasks: Task[] }) {
  const marcos = p.planning?.marcos ?? [];
  const phase = PDCA.find((x) => x.id === pdcaPhase(tasks));
  return (
    <section className="psi-card space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl font-bold">{p.nome}</h2><span className="rounded-full border border-primary/50 px-2.5 py-0.5 text-xs font-semibold text-primary">{PROJECT_STATUS[p.status] ?? p.status}</span></div>
        <p className="mt-1 text-muted-foreground">{p.objetivo}</p>
        <p className="mt-2 text-sm">Criado em {fmtDateTime(p.created_at)} · Prazo {fmtDate(p.deadline)} · Fase atual: <strong>{phase?.label ?? '—'}</strong> · {tasks.length} {tasks.length === 1 ? 'tarefa' : 'tarefas'}, {tasks.filter((t) => t.status === 'concluida').length} concluídas</p>
        <div className="mt-4 max-w-md"><PsiProgress value={projectProgress(tasks, marcos)} label="Progresso" /></div>
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Etapas</h3>
        {marcos.length ? <ul className="space-y-2">{marcos.map((m) => (
          <li key={m.id} className="flex items-start gap-3 text-sm">{m.feito ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}
            <span><strong>{m.titulo}</strong> — {fmtDate(m.data)} · {PHASES.find((f) => f.id === m.fase)?.label ?? m.fase} · {m.feito ? 'concluída' : 'pendente'}</span></li>
        ))}</ul> : <p className="text-sm text-muted-foreground">Sem etapas.</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground md:col-span-2">Planejamento</h3>
        {FIELDS.filter((f) => !['nome', 'objetivo'].includes(f.id)).map((f) => <Field key={f.id} label={f.label} value={p.details?.[f.id]} />)}
        {PEST.map((x) => <Field key={x.id} label={x.label} value={p.planning?.pest?.[x.id]} />)}
        <Field label="Resultados até agora" value={p.planning?.resultados} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div><h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Indicadores do planejamento</h3>
          <List items={(p.planning?.indicadores ?? []).map((i) => `${i.nome}: ${i.atual} de ${i.meta}`)} empty="Nenhum indicador no planejamento." /></div>
        <div><h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Aprendizados dos ciclos</h3>
          <List items={(p.planning?.aprendizados ?? []).map((a) => `${fmtDate(a.data)} — ${a.texto}`)} empty="Nenhum ciclo fechado ainda." /></div>
      </div>
    </section>
  );
}

export function ProjetosTab({ userId }: { userId: string }) {
  const projects = useProjects(userId), tasks = useAllTasks(userId);
  if (projects.isLoading || tasks.isLoading) return <Loading />;
  if (projects.error || tasks.error) return <Failed />;
  if (!projects.data?.length) return <Empty>Este usuário ainda não criou um projeto.</Empty>;
  return <div className="space-y-6">{projects.data.map((p) => <ProjectCard key={p.id} p={p} tasks={(tasks.data ?? []).filter((t) => t.project_id === p.id)} />)}</div>;
}

export function TarefasTab({ userId, slug }: { userId: string; slug: string }) {
  const projects = useProjects(userId), tasks = useAllTasks(userId);
  const today = dayInSaoPaulo(new Date());
  if (projects.isLoading || tasks.isLoading) return <Loading />;
  if (projects.error || tasks.error) return <Failed />;
  const list = [...(tasks.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const pname = new Map((projects.data ?? []).map((p) => [p.id, p.nome]));
  const sit = (t: Task) => taskSituation(t.status, t.prazo, today);
  const n = (s: string) => list.filter((t) => sit(t) === s).length;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Tarefas criadas" value={list.length} /><Stat label="Pendentes" value={n('pendente')} /><Stat label="Atrasadas" value={n('atrasada')} tone="alerta" /><Stat label="Concluídas" value={n('concluida')} />
      </div>
      <CsvButton label="Exportar tarefas" filename={`tarefas_${slug}.csv`} build={() => ({
        headers: ['Tarefa', 'Projeto', 'Situação', 'Andamento', 'Prazo', 'Prioridade', 'Criada por', 'Resultado', 'Motivo', 'Criada em'],
        rows: list.map((t) => [t.nome, pname.get(t.project_id) ?? '', SITUATION_LABEL[sit(t)], TASK_STATUS[t.status as ActionStatus]?.label ?? t.status, t.prazo ? fmtDay(t.prazo) : '', t.prioridade, t.origem === 'mentor' ? 'Mentor' : 'Usuário', t.resultado, t.motivo_nao, fmtDateTime(t.created_at)]),
      })} />
      {!list.length ? <Empty>Este usuário ainda não tem tarefas.</Empty> : (
        <div className="space-y-3">{list.map((t) => {
          const st = TASK_STATUS[t.status as ActionStatus]; const s = sit(t);
          return (
            <div key={t.id} className="psi-card !p-5">
              <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{t.nome}</p>
                <span className={cn('rounded-full border px-2 py-0.5 text-xs', st?.tone)}>{st?.label ?? t.status}</span>
                {s === 'atrasada' && <span className="rounded-full border border-accent px-2 py-0.5 text-xs font-bold text-accent">Atrasada</span>}
                {t.origem === 'mentor' && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs text-accent">Criada por mentor</span>}</div>
              <p className="mt-1 text-sm text-muted-foreground">{pname.get(t.project_id) ?? 'Sem projeto'} · Criada em {fmtDateTime(t.created_at)} · Prazo {fmtDate(t.prazo)} · Prioridade {t.prioridade}{t.competencia ? ` · ${t.competencia}` : ''}{t.indicador ? ` · Indicador: ${t.indicador}` : ''}</p>
              <div className="mt-2 space-y-0.5 text-sm">
                {t.descricao && <p>{t.descricao}</p>}{t.resultado && <p>Resultado: <strong>{t.resultado}</strong></p>}{t.motivo_nao && <p>Motivo: {t.motivo_nao}</p>}
                {t.bloqueio && <p>Bloqueio: {t.bloqueio}</p>}{t.comentario && <p>Comentário: {t.comentario}</p>}{t.evidencia && <p>Evidência: {t.evidencia}</p>}
              </div>
            </div>
          );
        })}</div>
      )}
    </div>
  );
}

export function DiarioTab({ userId }: { userId: string }) {
  const { data, isLoading, error } = useEntries(userId);
  const projects = useProjects(userId);
  if (isLoading) return <Loading />;
  if (error) return <Failed />;
  if (!data?.length) return <Empty>Nenhum registro no diário.</Empty>;
  const pname = new Map((projects.data ?? []).map((p) => [p.id, p.nome]));
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{data.length} {data.length === 1 ? 'dia registrado' : 'dias registrados'}, do mais recente para o mais antigo.</p>
      {data.map((e) => (
        <div key={e.id} className="psi-card !p-5">
          <p className="font-semibold">{fmtDay(e.dia)} <span className="ml-2 text-xs font-normal text-muted-foreground">registro {e.modo === 'rapido' ? 'rápido' : 'completo'}</span></p>
          <div className="mt-2 space-y-1 text-sm">{JQ.filter((q) => e.respostas?.[q.id]).map((q) => <p key={q.id}><span className="text-muted-foreground">{q.texto}</span> {e.respostas[q.id]}</p>)}</div>
          {!!e.comportamentos?.length && <p className="mt-2 text-xs text-muted-foreground">Comportamentos: {e.comportamentos.join(', ')}</p>}
          <p className="mt-1 text-xs text-muted-foreground">{[e.project_id && `Projeto: ${pname.get(e.project_id) ?? '—'}`, e.meta && `Meta: ${e.meta}`, e.indicador && `Indicador: ${e.indicador}`, e.competencia && `Competência: ${e.competencia}`, e.bloqueio && `Ponto de atenção: ${e.bloqueio}`].filter(Boolean).join(' · ')}</p>
        </div>
      ))}
    </div>
  );
}

export function EvolucaoTab({ userId }: { userId: string }) {
  const { data, isLoading, error } = useIndicators(userId);
  if (isLoading) return <Loading />;
  if (error) return <Failed />;
  if (!data?.indicators.length) return <Empty>Nenhum indicador cadastrado.</Empty>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {data.indicators.map((i) => {
        const recs = data.records.filter((r) => r.indicator_id === i.id);
        const st = indicatorStats(i, recs);
        return (
          <div key={i.id} className="psi-card">
            <p className="font-semibold">{i.nome}</p>{i.descricao && <p className="text-sm text-muted-foreground">{i.descricao}</p>}
            <p className="mt-1 text-2xl font-extrabold">{fmtNum(st.atual, i.unidade)} <span className="text-sm font-normal text-muted-foreground">de {fmtNum(i.meta, i.unidade)} · início {fmtNum(i.valor_inicial, i.unidade)}</span></p>
            <div className="mt-3"><PsiProgress value={st.progresso} label={`Tendência: ${st.tendencia.replace('_', ' ')}`} /></div>
            <h3 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Histórico de registros</h3>
            {recs.length ? <ul className="space-y-1 text-sm">{[...recs].reverse().map((r) => <li key={r.id}><span className="text-muted-foreground">{fmtDay(r.data)}</span> — <strong>{fmtNum(r.valor, i.unidade)}</strong>{r.nota ? ` · ${r.nota}` : ''}</li>)}</ul> : <p className="text-sm text-muted-foreground">Nenhum registro ainda.</p>}
          </div>
        );
      })}
    </div>
  );
}

export const SinaisTab = ({ userId }: { userId: string }) => <SignalsPanel userId={userId} readOnly />;

const SESSION_FIELDS: [keyof MirrorSession, string][] = [
  ['objetivo', 'Objetivo'], ['situacao', 'Situação discutida'], ['insights', 'Insights'], ['bloqueios', 'Bloqueios'],
  ['decisoes', 'Decisões'], ['intervencoes', 'Intervenções'], ['acoes_combinadas', 'Ações combinadas'], ['prazos', 'Prazos'],
];
const LINK_STATUS: Record<string, string> = { ativo: 'Autorizado', pendente: 'Convite aguardando resposta', recusado: 'Recusado' };

export function MentoriaTab({ userId }: { userId: string }) {
  const { data, isLoading, error } = useMentoria(userId);
  if (isLoading) return <Loading />;
  if (error || !data) return <Failed />;
  return (
    <div className="space-y-6">
      <Section title="Mentores">
        <List items={data.links.map((l) => `${data.names.get(l.mentor_id) ?? 'Mentor'} — ${LINK_STATUS[l.status] ?? l.status} · diário ${l.compartilha_diario ? 'compartilhado' : 'não compartilhado'} · desde ${fmtDate(l.created_at)}`)} empty="Nenhum mentor vinculado." />
      </Section>
      {data.sessions.length ? data.sessions.map((s) => (
        <section key={s.id} className="psi-card">
          <p className="text-sm text-primary">{fmtDate(s.data)} · {data.names.get(s.mentor_id) ?? 'Mentor'}</p><p className="text-lg font-bold">{s.tema || 'Sessão'}</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">{SESSION_FIELDS.map(([k, l]) => <Field key={k} label={l} value={s[k]} />)}<Field label="Próxima sessão" value={s.proxima_sessao ? fmtDateTime(s.proxima_sessao) : null} /></div>
        </section>
      )) : <Empty>Nenhuma sessão de mentoria registrada.</Empty>}
      <p className="text-sm text-muted-foreground">As notas privadas do mentor e o conteúdo das conversas com o Mentor IA não aparecem aqui.</p>
    </div>
  );
}

/** Linha do tempo individual: tudo o que o usuário fez, com filtros por data (período), projeto e tipo. */
export function TimelineTab({ userId, nome, slug, de, ate, params, set }: { userId: string; nome: string; slug: string; de: string; ate: string; params: URLSearchParams; set: (k: string, v: string) => void }) {
  const projeto = params.get('projeto') ?? '';
  const grupo = EVENT_GROUPS[params.get('tipo') ?? ''] ? params.get('tipo')! : '';
  const tipos = grupo ? EVENT_GROUPS[grupo].tipos : undefined;
  const projects = useProjects(userId);
  const tl = useTimeline(de, ate, userId, projeto, grupo, tipos);
  const sess = useUsageSessions(de, ate, userId);
  const pname = useMemo(() => new Map((projects.data ?? []).map((p) => [p.id, p.nome])), [projects.data]);
  const days = useMemo(() => groupByDay(tl.data ?? []), [tl.data]);
  const sel = 'mt-1 block h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground';
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm text-muted-foreground">Projeto
          <select value={projeto} onChange={(e) => set('projeto', e.target.value)} className={sel}><option value="">Todos</option>{(projects.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
        <label className="text-sm text-muted-foreground">Tipo de atividade
          <select value={grupo} onChange={(e) => set('tipo', e.target.value)} className={sel}><option value="">Todos</option>{Object.entries(EVENT_GROUPS).map(([k, g]) => <option key={k} value={k}>{g.label}</option>)}</select></label>
        <CsvButton label="Exportar linha do tempo" filename={`linha-do-tempo_${slug}_${de}_a_${ate}.csv`}
          build={async () => activitiesCsv(await fetchActivities(de, ate, userId, Infinity, { projectId: projeto || undefined, tipos }), new Map([[userId, nome]]), pname)} />
      </div>
      {tl.error ? <Failed /> : tl.isLoading ? <Loading /> : !days.length ? <Empty>Nenhuma atividade com esses filtros neste período.</Empty> : (
        <>
          {(tl.data?.length ?? 0) >= TIMELINE_LIMIT && <p className="text-sm text-muted-foreground">Mostrando as {TIMELINE_LIMIT} atividades mais recentes. A exportação traz todas.</p>}
          {days.map((d) => (
            <section key={d.dia} className="psi-card">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">{fmtDay(d.dia)} · {d.rows.length} {d.rows.length === 1 ? 'atividade' : 'atividades'}</h2>
              <ol className="space-y-3 border-l border-border pl-5">
                {d.rows.map((a) => {
                  const dur = a.tipo === 'acesso' && a.ref_id ? sess.data?.get(a.ref_id) : undefined;
                  const extra = [a.project_id && pname.get(a.project_id) && `Projeto: ${pname.get(a.project_id)}`, a.item && a.item !== a.descricao && !['Acesso', 'Meu Mapa', 'Cadastro', 'Mentor', 'Mentor IA'].includes(a.item) && `Item: ${a.item}`, dur != null && `Tempo de uso: ${fmtDuration(dur)}`].filter(Boolean).join(' · ');
                  return (
                    <li key={a.id} className="relative text-sm">
                      <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                      <p><span className="text-muted-foreground">{new Date(a.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })}</span> <span className="ml-2 font-semibold text-primary">{TIPO_LABEL[a.tipo] ?? a.tipo}</span></p>
                      <p className="break-words">{a.descricao}</p>
                      {extra && <p className="text-xs text-muted-foreground">{extra}</p>}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
