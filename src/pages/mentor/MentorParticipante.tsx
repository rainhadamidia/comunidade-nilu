import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { PsiProgress } from '@/features/psi/components/PsiProgress';
import { STATUS as TASK_STATUS, type ActionStatus } from '@/features/psi/acoes/content';
import { pdcaPhase, todayISO } from '@/features/psi/acoes/engine';
import { PDCA } from '@/features/psi/acoes/content';
import { useEntries } from '@/features/psi/diario/api';
import { QUESTIONS as JQ } from '@/features/psi/diario/content';
import { useIndicators } from '@/features/psi/evolucao/api';
import { fmtNum, indicatorStats } from '@/features/psi/evolucao/engine';
import { DIMENSIONS, STORY_PROMPTS } from '@/features/psi/mapa/content';
import { computeMap } from '@/features/psi/mapa/engine';
import { useMentorMap, useMentorMutations, useMentorOverview, useNotes, type ParticipantRow, type Session } from '@/features/psi/mentor/api';
import { buildBriefing } from '@/features/psi/mentor/engine';
import { AlertList, Section, StatusBadge, fmtDate } from '@/features/psi/mentor/ui';
import { cn } from '@/lib/utils';
import { MentorIAChat } from '@/features/psi/inteligencia/MentorIAChat';
import { SignalsPanel } from '@/features/psi/inteligencia/SignalsPanel';

const TABS = [
  ['briefing', 'Briefing'], ['ia', 'Mentor IA'], ['sinais', 'Sinais'], ['mapa', 'Meu Mapa'], ['projeto', 'Projeto'], ['acoes', 'Tarefas'],
  ['diario', 'Diário'], ['evolucao', 'Evolução'], ['sessoes', 'Sessões'], ['notas', 'Notas privadas'],
] as const;
type Tab = typeof TABS[number][0];

const List = ({ items, empty = '—' }: { items: (string | null | undefined)[]; empty?: string }) => {
  const v = items.filter(Boolean) as string[];
  return v.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{v.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="text-sm text-muted-foreground">{empty}</p>;
};

export default function MentorParticipante() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, isLoading } = useMentorOverview(user?.id);
  const [params, setParams] = useSearchParams();
  const tab = (params.get('aba') as Tab) || 'briefing';
  const p = data?.participants.find((x) => x.id === id);

  if (isLoading) return <p className="text-muted-foreground">Carregando…</p>;
  if (!p) return (
    <div className="psi-card text-center"><p className="font-semibold">Participante não encontrado ou sem autorização.</p>
      <Link to="/mentor/participantes" className="mt-3 inline-block text-primary">Voltar à lista</Link></div>
  );
  return (
    <div className="space-y-6">
      <Link to="/mentor/participantes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Participantes</Link>
      <header className="psi-card flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">{p.nome}</h1><StatusBadge status={p.status} /></div>
          <p className="mt-1 text-muted-foreground">{p.mainProject ? p.mainProject.nome : 'Sem projeto'} · Última atividade {fmtDate(p.last)} · Próxima sessão {fmtDate(p.nextSession, true)}</p>
        </div>
        <div className="w-full md:w-64"><PsiProgress value={p.progresso} label="Projeto principal" /></div>
      </header>
      <nav aria-label="Seções do participante" className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" onClick={() => setParams((s) => { s.set('aba', k); return s; }, { replace: true })}
            className={cn('whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors', tab === k ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>{l}</button>
        ))}
      </nav>
      {tab === 'briefing' && <BriefingTab p={p} />}
      {tab === 'ia' && <div className="psi-card h-[70vh]"><MentorIAChat modo="mentor" participantId={p.id} /></div>}
      {tab === 'sinais' && <SignalsPanel userId={p.id} readOnly />}
      {tab === 'mapa' && <MapaTab p={p} />}
      {tab === 'projeto' && <ProjetoTab p={p} />}
      {tab === 'acoes' && <AcoesTab p={p} />}
      {tab === 'diario' && <DiarioTab p={p} />}
      {tab === 'evolucao' && <EvolucaoTab p={p} />}
      {tab === 'sessoes' && <SessoesTab p={p} />}
      {tab === 'notas' && <NotasTab p={p} />}
    </div>
  );
}

function BriefingTab({ p }: { p: ParticipantRow }) {
  const last = p.sessions[0] ?? null;
  const b = useMemo(() => buildBriefing(p.tasks, last, todayISO()), [p, last]);
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Preparação da próxima sessão {b.desde ? `— comparando com a sessão de ${fmtDate(b.desde)}` : '— ainda não há sessão registrada'}. Gerado por regras a partir dos registros do participante.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Combinado na sessão anterior"><p className="whitespace-pre-line text-sm">{b.combinado || '—'}</p>{last?.prazos && <p className="mt-2 text-sm text-muted-foreground">Prazos: {last.prazos}</p>}</Section>
        <Section title="Alertas"><AlertList alerts={p.alerts} /></Section>
        <Section title="O que foi executado"><List items={b.executadas.map((x) => x.nome)} empty="Nada concluído desde a última sessão." /></Section>
        <Section title="O que não foi executado"><List items={b.naoExecutadas.map((x) => `${x.nome}${x.motivo ? ` — ${x.motivo}` : ''}`)} empty="Nenhuma pendência." /></Section>
        <Section title="Resultados"><List items={b.executadas.filter((x) => x.resultado).map((x) => `${x.nome}: ${x.resultado}`)} empty="Sem resultados registrados." /></Section>
        <Section title="Bloqueios"><List items={[...b.bloqueios, last?.bloqueios]} empty="Nenhum bloqueio relatado." /></Section>
        <Section title="Mudanças e evolução"><p className="text-sm">Progresso do projeto principal: <strong>{p.progresso}%</strong>. {p.tasks.length} ações no total, {p.tasks.filter((t) => t.status === 'concluida').length} concluídas.</p></Section>
        <Section title="Próximas prioridades"><List items={b.prioridades.map((x) => `${x.nome}${x.prazo ? ` (até ${fmtDate(x.prazo)})` : ''}`)} empty="Nenhuma ação aberta." /></Section>
      </div>
    </div>
  );
}

function MapaTab({ p }: { p: ParticipantRow }) {
  const { data, isLoading } = useMentorMap(p.id);
  const r = useMemo(() => computeMap(data?.answers ?? {}), [data]);
  if (isLoading) return <p className="text-muted-foreground">Carregando…</p>;
  if (!data || !r.answered) return <p className="psi-card text-muted-foreground">O participante ainda não respondeu o Meu Mapa.</p>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title={`Respostas (${r.answered}/${r.total})`}><PsiProgress value={Math.round((r.answered / r.total) * 100)} label="Mapa respondido" /></Section>
      <Section title="Resumo"><List items={[r.resumo.forca && `Força: ${r.resumo.forca.label}`, r.resumo.atencao && `Atenção: ${r.resumo.atencao.label}`, r.resumo.prioridade && `Prioridade: ${r.resumo.prioridade.label}`, r.resumo.proximaAcao && `Próxima ação: ${r.resumo.proximaAcao}`]} /></Section>
      <Section title="Competências">{r.competencias.map((c) => <div key={c.id} className="mb-2"><PsiProgress value={c.score} label={c.label} /></div>)}</Section>
      <Section title="Bloqueios">{r.bloqueios.map((c) => <div key={c.id} className="mb-2"><PsiProgress value={c.score} label={c.label} /></div>)}</Section>
      <Section title="SWOT" className="lg:col-span-2">
        <div className="grid gap-4 md:grid-cols-4">
          {([['Forças', r.swot.forcas], ['Fraquezas', r.swot.fraquezas], ['Oportunidades', r.swot.oportunidades], ['Ameaças', r.swot.ameacas]] as const).map(([t, v]) => <div key={t}><p className="mb-1 font-semibold">{t}</p><List items={v} /></div>)}
        </div>
      </Section>
      <Section title="Prioridades (GUT)"><ol className="space-y-1 text-sm">{r.gut.slice(0, 5).map((g) => <li key={g.id}><strong>{g.label}</strong> — {g.total} pontos</li>)}</ol></Section>
      <Section title="Pontos cegos e retorno do participante">
        <List items={r.pontosCegos} empty="Nenhum ponto cego identificado." />
        <div className="mt-3"><List items={Object.entries(data.feedback ?? {}).map(([k, f]) => `${k}: ${f.status === 'confirmo' ? 'faz sentido' : f.status === 'discordo' ? 'não concorda' : 'sem resposta'}${f.contexto ? ` — ${f.contexto}` : ''}`)} empty="" /></div>
      </Section>
      <Section title="Minha História" className="lg:col-span-2">
        <div className="space-y-4">{STORY_PROMPTS.map((s) => <div key={s.id}><p className="font-semibold">{s.titulo}</p><p className="whitespace-pre-line text-sm text-muted-foreground">{data.story?.[s.id] || '—'}</p></div>)}</div>
      </Section>
    </div>
  );
}

function ProjetoTab({ p }: { p: ParticipantRow }) {
  const pr = p.mainProject;
  if (!pr) return <p className="psi-card text-muted-foreground">O participante ainda não criou um projeto.</p>;
  const tasks = p.tasks.filter((t) => t.project_id === pr.id) as unknown as { status: ActionStatus; prazo: string | null; data_inicio: string | null }[];
  const phase = PDCA.find((x) => x.id === pdcaPhase(tasks));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title="Projeto" className="lg:col-span-2">
        <h3 className="text-2xl font-bold">{pr.nome}</h3>
        <p className="mt-1 text-muted-foreground">{pr.objetivo}</p>
        <p className="mt-2 text-sm">Prazo: {fmtDate(pr.deadline)} · Fase atual: <strong>{phase?.label}</strong></p>
        {p.projects.length > 1 && <p className="mt-2 text-sm text-muted-foreground">Outros projetos: {p.projects.filter((x) => x.id !== pr.id).map((x) => x.nome).join(', ')}</p>}
      </Section>
      <Section title="Metas e marcos"><List items={(pr.planning?.marcos ?? []).map((m) => `${m.feito ? '✓ ' : ''}${m.titulo} — ${fmtDate(m.data)}`)} empty="Sem marcos." /></Section>
      <Section title="Resultado desejado"><p className="text-sm">{pr.details?.resultado || '—'}</p><p className="mt-2 text-sm text-muted-foreground">Critério de sucesso: {pr.details?.criterio || '—'}</p></Section>
      <Section title="Aprendizados dos ciclos (PDCA)" className="lg:col-span-2"><List items={(pr.planning?.aprendizados ?? []).map((a) => `${fmtDate(a.data)} — ${a.texto}`)} empty="Nenhum ciclo fechado ainda." /></Section>
    </div>
  );
}

function AcoesTab({ p }: { p: ParticipantRow }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button onClick={() => setOpen(true)} disabled={!p.projects.length}><Plus className="mr-1 h-4 w-4" />Nova atividade</Button></div>
      {!p.projects.length && <p className="text-sm text-muted-foreground">Para criar atividades, o participante precisa ter um projeto.</p>}
      <div className="space-y-3">
        {p.tasks.length ? [...p.tasks].sort((a, b) => (a.prazo ?? '9').localeCompare(b.prazo ?? '9')).map((t) => {
          const st = TASK_STATUS[t.status as ActionStatus];
          return (
            <div key={t.id} className="psi-card !p-5">
              <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{t.nome}</p>
                <span className={cn('rounded-full border px-2 py-0.5 text-xs', st?.tone)}>{st?.label}</span>
                {t.origem === 'mentor' && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs text-accent">Criada por mentor</span>}</div>
              <p className="mt-1 text-sm text-muted-foreground">Prazo {fmtDate(t.prazo)} · Prioridade {t.prioridade}{t.competencia ? ` · ${t.competencia}` : ''}</p>
              {(t.resultado || t.comentario || t.evidencia || t.motivo_nao) && (
                <div className="mt-2 space-y-0.5 text-sm">{t.resultado && <p>Resultado: <strong>{t.resultado}</strong></p>}{t.motivo_nao && <p>Motivo: {t.motivo_nao}</p>}{t.comentario && <p>Comentário: {t.comentario}</p>}{t.evidencia && <p>Evidência: {t.evidencia}</p>}</div>
              )}
            </div>
          );
        }) : <p className="psi-card text-muted-foreground">Nenhuma tarefa ainda.</p>}
      </div>
      <TaskDialog p={p} open={open} onOpenChange={setOpen} />
    </div>
  );
}

function TaskDialog({ p, open, onOpenChange }: { p: ParticipantRow; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { createTask } = useMentorMutations();
  const { data: ind } = useIndicators(p.id);
  const comps = Object.values(DIMENSIONS).filter((d) => d.kind === 'competencia');
  const blank = { nome: '', descricao: '', project_id: p.mainProject?.id ?? p.projects[0]?.id ?? '', competencia: '', prioridade: 'media', data_inicio: todayISO(), prazo: '', indicador: '', orientacao: '', resultado_esperado: '' };
  const [f, setF] = useState(blank);
  const s = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const sel = 'mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-psi max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>Nova atividade para {p.nome}</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          try {
            const clean = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? null : v]));
            await createTask.mutateAsync({ ...clean, user_id: p.id, status: 'nao_iniciada', responsavel: p.nome });
            toast.success('Atividade criada. Ela já aparece em Minhas Ações do participante.'); setF(blank); onOpenChange(false);
          } catch { toast.error('Não foi possível criar a atividade.'); }
        }}>
          <div><Label htmlFor="mt-nome">Nome</Label><Input id="mt-nome" required value={f.nome} onChange={s('nome')} className="mt-2 h-11" placeholder="Ex.: Ligar para 5 clientes antigos" /></div>
          <div><Label htmlFor="mt-desc">Descrição</Label><Textarea id="mt-desc" value={f.descricao} onChange={s('descricao')} className="mt-2" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="mt-proj">Projeto</Label><select id="mt-proj" required value={f.project_id} onChange={s('project_id')} className={sel}>{p.projects.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
            <div><Label htmlFor="mt-comp">Competência</Label><select id="mt-comp" value={f.competencia} onChange={s('competencia')} className={sel}><option value="">—</option>{comps.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}</select></div>
            <div><Label htmlFor="mt-pri">Prioridade</Label><select id="mt-pri" value={f.prioridade} onChange={s('prioridade')} className={sel}><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select></div>
            <div><Label htmlFor="mt-ind">Indicador relacionado</Label><select id="mt-ind" value={f.indicador} onChange={s('indicador')} className={sel}><option value="">—</option>{(ind?.indicators ?? []).map((i) => <option key={i.id} value={i.nome}>{i.nome}</option>)}</select></div>
            <div><Label htmlFor="mt-data">Data</Label><Input id="mt-data" type="date" value={f.data_inicio} onChange={s('data_inicio')} className="mt-2 h-11" /></div>
            <div><Label htmlFor="mt-prazo">Prazo</Label><Input id="mt-prazo" type="date" value={f.prazo} onChange={s('prazo')} className="mt-2 h-11" /></div>
          </div>
          <div><Label htmlFor="mt-ori">Orientação</Label><Textarea id="mt-ori" value={f.orientacao} onChange={s('orientacao')} className="mt-2" placeholder="Como fazer, por onde começar." /></div>
          <div><Label htmlFor="mt-res">Resultado esperado</Label><Input id="mt-res" value={f.resultado_esperado} onChange={s('resultado_esperado')} className="mt-2 h-11" placeholder="Ex.: 2 reuniões marcadas" /></div>
          <Button type="submit" className="w-full" disabled={createTask.isPending}>Criar atividade</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DiarioTab({ p }: { p: ParticipantRow }) {
  const { data, isLoading } = useEntries(p.link.compartilha_diario ? p.id : undefined);
  if (!p.link.compartilha_diario) return <p className="psi-card flex items-center gap-2 text-muted-foreground"><Lock className="h-4 w-4" />O participante não autorizou o compartilhamento do Diário de Bordo.</p>;
  if (isLoading) return <p className="text-muted-foreground">Carregando…</p>;
  if (!data?.length) return <p className="psi-card text-muted-foreground">Nenhum registro no diário.</p>;
  return (
    <div className="space-y-3">
      {data.slice(0, 30).map((e) => (
        <div key={e.id} className="psi-card !p-5">
          <p className="font-semibold">{fmtDate(e.dia)}</p>
          <div className="mt-2 space-y-1 text-sm">{JQ.filter((q) => e.respostas?.[q.id]).map((q) => <p key={q.id}><span className="text-muted-foreground">{q.texto}</span> {e.respostas[q.id]}</p>)}</div>
          {!!e.comportamentos?.length && <p className="mt-2 text-xs text-muted-foreground">Comportamentos: {e.comportamentos.join(', ')}</p>}
        </div>
      ))}
    </div>
  );
}

function EvolucaoTab({ p }: { p: ParticipantRow }) {
  const { data, isLoading } = useIndicators(p.id);
  if (isLoading) return <p className="text-muted-foreground">Carregando…</p>;
  if (!data?.indicators.length) return <p className="psi-card text-muted-foreground">Nenhum indicador cadastrado.</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {data.indicators.map((i) => {
        const st = indicatorStats(i, data.records.filter((r) => r.indicator_id === i.id));
        return (
          <div key={i.id} className="psi-card">
            <p className="font-semibold">{i.nome}</p>
            <p className="mt-1 text-2xl font-extrabold">{fmtNum(st.atual, i.unidade)} <span className="text-sm font-normal text-muted-foreground">de {fmtNum(i.meta, i.unidade)}</span></p>
            <div className="mt-3"><PsiProgress value={st.progresso} label={`Tendência: ${st.tendencia.replace('_', ' ')}`} /></div>
          </div>
        );
      })}
    </div>
  );
}

const SESSION_FIELDS: [keyof Session, string][] = [
  ['objetivo', 'Objetivo'], ['situacao', 'Situação discutida'], ['insights', 'Insights'], ['bloqueios', 'Bloqueios'],
  ['decisoes', 'Decisões'], ['intervencoes', 'Intervenções'], ['acoes_combinadas', 'Ações combinadas'], ['prazos', 'Prazos'],
];

function SessoesTab({ p }: { p: ParticipantRow }) {
  const [edit, setEdit] = useState<Partial<Session> | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-3"><p className="text-sm text-muted-foreground">Sessões ficam visíveis para o participante. Use Notas privadas para o que for só seu.</p>
        <Button onClick={() => setEdit({ data: todayISO(), tema: '' })}><Plus className="mr-1 h-4 w-4" />Registrar sessão</Button></div>
      {p.sessions.length ? p.sessions.map((s) => (
        <button key={s.id} type="button" onClick={() => setEdit(s)} className="psi-card psi-card-interactive block w-full text-left">
          <p className="text-sm text-primary">{fmtDate(s.data)}</p><p className="text-lg font-bold">{s.tema || 'Sessão'}</p>
          {s.acoes_combinadas && <p className="mt-1 text-sm text-muted-foreground">Combinado: {s.acoes_combinadas}</p>}
          {s.proxima_sessao && <p className="mt-1 text-sm">Próxima: {fmtDate(s.proxima_sessao, true)}</p>}
        </button>
      )) : <p className="psi-card text-muted-foreground">Nenhuma sessão registrada.</p>}
      {edit && <SessionDialog p={p} value={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function SessionDialog({ p, value, onClose }: { p: ParticipantRow; value: Partial<Session>; onClose: () => void }) {
  const { saveSession } = useMentorMutations();
  const [f, setF] = useState<Partial<Session>>(value);
  const local = f.proxima_sessao ? new Date(new Date(f.proxima_sessao).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="theme-psi max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{value.id ? 'Editar sessão' : 'Registrar sessão'}</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          const { id, data, tema, objetivo, situacao, insights, bloqueios, decisoes, intervencoes, acoes_combinadas, prazos, proxima_sessao } = f;
          try { await saveSession.mutateAsync({ id, participant_id: p.id, data, tema, objetivo, situacao, insights, bloqueios, decisoes, intervencoes, acoes_combinadas, prazos, proxima_sessao: proxima_sessao || null }); toast.success('Sessão salva.'); onClose(); }
          catch { toast.error('Não foi possível salvar a sessão.'); }
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="s-data">Data</Label><Input id="s-data" type="date" required value={f.data ?? ''} onChange={(e) => setF({ ...f, data: e.target.value })} className="mt-2 h-11" /></div>
            <div><Label htmlFor="s-tema">Tema</Label><Input id="s-tema" required value={f.tema ?? ''} onChange={(e) => setF({ ...f, tema: e.target.value })} className="mt-2 h-11" /></div>
          </div>
          {SESSION_FIELDS.map(([k, l]) => (
            <div key={k}><Label htmlFor={`s-${k}`}>{l}</Label><Textarea id={`s-${k}`} rows={2} value={(f[k] as string) ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="mt-2" /></div>
          ))}
          <div><Label htmlFor="s-prox">Próxima sessão</Label><Input id="s-prox" type="datetime-local" value={local} onChange={(e) => setF({ ...f, proxima_sessao: e.target.value ? new Date(e.target.value).toISOString() : null })} className="mt-2 h-11" /></div>
          <Button type="submit" className="w-full" disabled={saveSession.isPending}>Salvar sessão</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NotasTab({ p }: { p: ParticipantRow }) {
  const { data } = useNotes(p.id);
  const { addNote } = useMentorMutations();
  const [t, setT] = useState('');
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><Lock className="h-4 w-4" />Somente você vê estas notas. O participante nunca tem acesso.</p>
      <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); if (!t.trim()) return; await addNote.mutateAsync({ participant_id: p.id, texto: t.trim() }); setT(''); }}>
        <Textarea aria-label="Nova nota privada" value={t} onChange={(e) => setT(e.target.value)} placeholder="Percepções, hipóteses, cuidados para a próxima conversa…" />
        <Button type="submit" disabled={addNote.isPending}>Salvar nota</Button>
      </form>
      {(data ?? []).map((n) => <div key={n.id} className="psi-card !p-5"><p className="text-xs text-muted-foreground">{fmtDate(n.created_at, true)}</p><p className="mt-1 whitespace-pre-line">{n.texto}</p></div>)}
    </div>
  );
}
