import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarClock, CheckCircle2, Circle, Loader2, NotebookPen, Trophy, TrendingUp, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { PsiProgress } from '@/features/psi/components/PsiProgress';
import { MentorConsent } from '@/features/psi/mentor/MentorConsent';
import { useProjects } from '@/features/psi/projeto/api';
import { useAllTasks } from '@/features/psi/acoes/api';
import { useIndicators } from '@/features/psi/evolucao/api';
import { useEntries } from '@/features/psi/diario/api';
import { todayISO } from '@/features/psi/acoes/engine';
import { fmtNum } from '@/features/psi/evolucao/engine';
import { buildDashboard } from '@/features/psi/dashboard/summary';
import { cn } from '@/lib/utils';

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

function SectionTitle({ icon: Icon, children }: { icon: typeof Zap; children: string }) {
  return <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground"><Icon className="h-4 w-4 text-primary" />{children}</h2>;
}

const PASSOS = {
  mapa: { titulo: 'Comece pelo Meu Mapa', texto: 'Responda o questionário para conhecer suas forças e pontos de atenção. Ele guia tudo o que vem depois.', to: '/psi/mapa', cta: 'IR PARA MEU MAPA' },
  projeto: { titulo: 'Crie seu projeto', texto: 'Escolha um objetivo importante para os próximos meses. Vamos ajudar a transformar em um plano.', to: '/psi/projeto', cta: 'CRIAR MEU PROJETO' },
  acoes: { titulo: 'Defina suas primeiras ações', texto: 'Um projeto avança com passos pequenos e concretos. Cadastre o que você vai fazer primeiro.', to: '/psi/acoes', cta: 'CRIAR AÇÕES' },
} as const;

const fmtDia = (dia: string, today: string) => {
  if (dia === today) return 'Hoje';
  const ontem = new Date(new Date(today + 'T12:00:00').getTime() - 864e5).toISOString().slice(0, 10);
  return dia === ontem ? 'Ontem' : new Date(dia + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
};

export default function PsiDashboard() {
  const { user } = useAuth();
  const uid = user?.id;
  const today = todayISO();
  const projects = useProjects(uid);
  const tasks = useAllTasks(uid);
  const inds = useIndicators(uid);
  const entries = useEntries(uid);
  const mapa = useQuery({
    queryKey: ['psi-map-done', uid], enabled: !!uid,
    queryFn: async () => (await supabase.from('psi_maps').select('completed_at').eq('user_id', uid!).maybeSingle()).data?.completed_at ?? null,
  });
  const sessao = useQuery({
    queryKey: ['psi-next-session', uid], enabled: !!uid,
    queryFn: async () => (await supabase.from('psi_mentor_sessions').select('proxima_sessao, tema').eq('participant_id', uid!)
      .gte('proxima_sessao', new Date().toISOString()).order('proxima_sessao').limit(1).maybeSingle()).data,
  });

  const nome = (user?.user_metadata?.display_name as string | undefined)?.split(' ')[0];
  const loading = [projects, tasks, inds, entries, mapa].some((q) => q.isLoading);
  if (!uid || loading) return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const d = buildDashboard({
    mapaConcluido: !!mapa.data, projects: projects.data ?? [], tasks: tasks.data ?? [],
    indicators: inds.data?.indicators ?? [], records: inds.data?.records ?? [], entries: entries.data ?? [], today,
  });
  const passo = d.passo && PASSOS[d.passo];
  const max = Math.max(1, ...d.semanas);
  const resumo = (r: Record<string, string>) => r.aprendi || r.aconteceu || r.fiz || r.proximo || Object.values(r).find(Boolean) || '';

  return (
    <div className="space-y-6">
      <header>
        {d.dia && <p className="text-sm font-semibold uppercase tracking-widest text-primary">Dia {d.dia.atual} de {d.dia.total}</p>}
        <h1 className="mt-3 text-3xl md:text-5xl font-extrabold">{saudacao()}{nome && <>, <span className="psi-gradient-text">{nome}</span></>}</h1>
        <p className="mt-3 text-lg text-muted-foreground">Que bom ter você aqui. Um passo de cada vez, seu projeto está ganhando forma.</p>
      </header>

      <MentorConsent />

      {passo && (
        <section className="psi-card border-primary/40">
          <SectionTitle icon={Zap}>Seu próximo passo</SectionTitle>
          <p className="text-2xl font-bold">{passo.titulo}</p>
          <p className="mt-2 text-muted-foreground">{passo.texto}</p>
          <Button asChild size="lg" className="psi-gradient-bg mt-6 h-14 w-full sm:w-auto text-base font-bold tracking-wide text-primary-foreground hover:opacity-90">
            <Link to={passo.to}>{passo.cta} <ArrowRight className="ml-1 h-5 w-5" /></Link>
          </Button>
        </section>
      )}

      {d.projeto && (
        <section className="psi-card">
          <p className="text-sm text-muted-foreground">Meu projeto</p>
          <h2 className="mt-1 text-2xl md:text-3xl font-bold">{d.projeto.nome}</h2>
          <p className="mt-2 text-base text-muted-foreground">{d.projeto.objetivo}</p>
          <div className="mt-6"><PsiProgress value={d.progresso} label="Progresso do projeto" /></div>
          <div className="mt-6 flex flex-col gap-3 lg:flex-row">
            <Button asChild size="lg" className="psi-gradient-bg h-14 flex-1 text-base font-bold tracking-wide text-primary-foreground hover:opacity-90">
              <Link to="/psi/projeto">CONTINUAR MEU PROJETO <ArrowRight className="ml-1 h-5 w-5" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-14 flex-1 text-base font-bold tracking-wide">
              <Link to="/psi/diario"><NotebookPen className="mr-1 h-5 w-5" /> REGISTRAR MEU DIA</Link>
            </Button>
          </div>
        </section>
      )}

      {(d.proxima || d.hoje.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          {d.proxima && !passo && (
            <section className="psi-card border-primary/40">
              <SectionTitle icon={Zap}>Seu próximo passo</SectionTitle>
              <p className="text-2xl font-bold">{d.proxima.nome}</p>
              {(d.proxima.orientacao || d.proxima.descricao) && <p className="mt-2 text-muted-foreground">{d.proxima.orientacao || d.proxima.descricao}</p>}
              {d.proxima.prazo && <p className="mt-4 text-sm font-semibold text-psi-orange">Prazo: {new Date(d.proxima.prazo + 'T12:00:00').toLocaleDateString('pt-BR')}</p>}
              <Link to="/psi/acoes" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Abrir em Minhas Ações <ArrowRight className="h-4 w-4" /></Link>
            </section>
          )}
          <section className="psi-card">
            <SectionTitle icon={CheckCircle2}>Hoje</SectionTitle>
            {d.hoje.length ? (
              <ul className="space-y-3">
                {d.hoje.map((t) => (
                  <li key={t.id} className="flex items-start gap-3 text-base">
                    {t.feita ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}
                    <span className={cn(t.feita && 'text-muted-foreground line-through')}>{t.nome}{t.prazo && t.prazo < today && <span className="ml-2 text-sm text-psi-orange">atrasada</span>}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted-foreground">Nenhuma ação para hoje. Que tal adiantar a próxima?</p>}
          </section>
        </div>
      )}

      {d.inds.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {d.inds.map((i) => (
            <Link key={i.id} to="/psi/evolucao?aba=indicadores" className="psi-card block transition-colors hover:border-primary/40">
              <p className="text-sm text-muted-foreground">{i.nome}</p>
              <p className="mt-2 text-2xl font-extrabold">{fmtNum(i.atual, i.unidade)}</p>
              <p className="text-sm text-muted-foreground">meta {fmtNum(i.meta, i.unidade)}</p>
              <div className="mt-4"><PsiProgress value={i.progresso} /></div>
            </Link>
          ))}
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="psi-card">
          <SectionTitle icon={NotebookPen}>Último registro no diário</SectionTitle>
          {d.ultimo ? (
            <>
              <p className="text-sm text-muted-foreground">{fmtDia(d.ultimo.dia, today)}</p>
              {resumo(d.ultimo.respostas) && <p className="mt-2 text-lg italic">“{resumo(d.ultimo.respostas)}”</p>}
            </>
          ) : <p className="text-muted-foreground">Você ainda não registrou nenhum dia. Leva 2 minutos e ajuda a enxergar seus padrões.</p>}
          <Link to="/psi/diario" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Registrar meu dia <ArrowRight className="h-4 w-4" /></Link>
        </section>

        <section className="psi-card">
          <SectionTitle icon={TrendingUp}>Constância no diário</SectionTitle>
          <div className="flex h-28 items-end gap-2" aria-label="Dias com registro nas últimas 6 semanas">
            {d.semanas.map((v, idx) => (
              <div key={idx} className="flex h-full flex-1 flex-col items-center gap-1">
                <div className="flex w-full flex-1 items-end"><div className={cn('w-full rounded-md', idx === 5 ? 'psi-gradient-bg' : 'bg-muted-foreground/30')} style={{ height: `${Math.max(4, (v / max) * 100)}%` }} /></div>
                <span className="text-xs text-muted-foreground">{idx === 5 ? 'Agora' : `S${idx + 1}`}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{d.semanas[5]} {d.semanas[5] === 1 ? 'dia registrado' : 'dias registrados'} nesta semana</p>
        </section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="psi-card">
          <SectionTitle icon={Trophy}>Conquistas</SectionTitle>
          {d.conquistas.length ? (
            <ul className="flex flex-wrap gap-2">
              {d.conquistas.map((c) => <li key={c.titulo} className="rounded-full border border-border bg-muted px-4 py-2 text-sm font-medium">{c.emoji} {c.titulo}</li>)}
            </ul>
          ) : <p className="text-muted-foreground">Suas conquistas aparecem aqui conforme você avança.</p>}
        </section>

        {sessao.data?.proxima_sessao && (
          <section className="psi-card">
            <SectionTitle icon={CalendarClock}>Próxima sessão com mentor</SectionTitle>
            <p className="text-xl font-bold capitalize">{new Date(sessao.data.proxima_sessao).toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })}</p>
            {sessao.data.tema && <p className="mt-1 text-muted-foreground">Última conversa: {sessao.data.tema}</p>}
          </section>
        )}
      </div>
    </div>
  );
}
