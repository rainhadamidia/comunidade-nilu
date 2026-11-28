import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2, Circle, NotebookPen, Trophy, TrendingUp, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PsiProgress } from '@/features/psi/components/PsiProgress';
import { psiDemo as d } from '@/features/psi/dashboard/demoData';
import { cn } from '@/lib/utils';
import { MentorConsent } from '@/features/psi/mentor/MentorConsent';

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

function SectionTitle({ icon: Icon, children }: { icon: typeof Zap; children: string }) {
  return <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground"><Icon className="h-4 w-4 text-primary" />{children}</h2>;
}

export default function PsiDashboard() {
  const max = Math.max(...d.evolucao);
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Dia {d.projeto.diaAtual} de {d.projeto.prazoDias}</p>
        <h1 className="mt-3 text-3xl md:text-5xl font-extrabold">{saudacao()}, <span className="psi-gradient-text">{d.participante.nome}</span></h1>
        <p className="mt-3 text-lg text-muted-foreground">Que bom ter você aqui. Um passo de cada vez, seu projeto está ganhando forma.</p>
      </header>

      <MentorConsent />

      {/* Projeto principal */}
      <section className="psi-card">
        <p className="text-sm text-muted-foreground">Meu projeto</p>
        <h2 className="mt-1 text-2xl md:text-3xl font-bold">{d.projeto.nome}</h2>
        <p className="mt-2 text-base text-muted-foreground">{d.projeto.meta}</p>
        <div className="mt-6"><PsiProgress value={d.projeto.progresso} label="Progresso do projeto" /></div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="psi-gradient-bg h-14 flex-1 text-base font-bold tracking-wide text-primary-foreground hover:opacity-90">
            <Link to="/psi/projeto">CONTINUAR MEU PROJETO <ArrowRight className="ml-1 h-5 w-5" /></Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-14 flex-1 text-base font-bold tracking-wide">
            <Link to="/psi/diario"><NotebookPen className="mr-1 h-5 w-5" /> REGISTRAR MEU DIA</Link>
          </Button>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Próxima ação */}
        <section className="psi-card border-primary/40">
          <SectionTitle icon={Zap}>Seu próximo passo</SectionTitle>
          <p className="text-2xl font-bold">{d.proximaAcao.titulo}</p>
          <p className="mt-2 text-muted-foreground">{d.proximaAcao.porque}</p>
          <p className="mt-4 text-sm font-semibold text-psi-orange">Tempo estimado: {d.proximaAcao.tempo}</p>
        </section>

        {/* Tarefas de hoje */}
        <section className="psi-card">
          <SectionTitle icon={CheckCircle2}>Hoje</SectionTitle>
          <ul className="space-y-3">
            {d.tarefasHoje.map((t) => (
              <li key={t.titulo} className="flex items-start gap-3 text-base">
                {t.feita ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}
                <span className={cn(t.feita && 'text-muted-foreground line-through')}>{t.titulo}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">{d.tarefasHoje.filter((t) => t.feita).length} de {d.tarefasHoje.length} concluídas</p>
        </section>
      </div>

      {/* Indicadores */}
      <section className="grid gap-4 sm:grid-cols-3">
        {d.indicadores.map((i) => (
          <div key={i.label} className="psi-card">
            <p className="text-sm text-muted-foreground">{i.label}</p>
            <p className="mt-2 text-3xl font-extrabold">{i.atual}<span className="text-lg font-semibold text-muted-foreground"> de {i.meta}</span></p>
            <div className="mt-4"><PsiProgress value={Math.round((i.atual / i.meta) * 100)} /></div>
          </div>
        ))}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="psi-card">
          <SectionTitle icon={NotebookPen}>Último registro no diário</SectionTitle>
          <p className="text-sm text-muted-foreground">{d.ultimoDiario.data}</p>
          <p className="mt-2 text-lg italic">“{d.ultimoDiario.texto}”</p>
        </section>

        <section className="psi-card">
          <SectionTitle icon={TrendingUp}>Evolução recente</SectionTitle>
          <div className="flex h-28 items-end gap-2" aria-label="Progresso nas últimas semanas">
            {d.evolucao.map((v, idx) => (
              <div key={idx} className="flex h-full flex-1 flex-col items-center gap-1">
                <div className="flex w-full flex-1 items-end"><div className={cn('w-full rounded-md', idx === d.evolucao.length - 1 ? 'psi-gradient-bg' : 'bg-muted-foreground/30')} style={{ height: `${(v / max) * 100}%` }} /></div>
                <span className="text-xs text-muted-foreground">S{idx + 1}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">+{d.evolucao.at(-1)! - d.evolucao.at(-2)!}% nesta semana</p>
        </section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="psi-card">
          <SectionTitle icon={Trophy}>Conquistas recentes</SectionTitle>
          <ul className="flex flex-wrap gap-2">
            {d.conquistas.map((c) => (
              <li key={c.titulo} className="rounded-full border border-border bg-muted px-4 py-2 text-sm font-medium">{c.emoji} {c.titulo}</li>
            ))}
          </ul>
        </section>

        {d.mentor && (
          <section className="psi-card">
            <SectionTitle icon={CalendarClock}>Próxima sessão com mentor</SectionTitle>
            <p className="text-xl font-bold">{d.mentor.quando}</p>
            <p className="mt-1 text-muted-foreground">com {d.mentor.nome}</p>
          </section>
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground">Dados demonstrativos</p>
    </div>
  );
}
