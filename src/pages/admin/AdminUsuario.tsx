import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { useDailyReport, useUsersReport } from '@/features/psi/admin/api';
import { fmtDuration, isOnline } from '@/features/psi/admin/engine';
import { DiarioTab, EvolucaoTab, MapaTab, MentoriaTab, MirrorBanner, PainelTab, ProjetosTab, SinaisTab, TarefasTab, TimelineTab } from '@/features/psi/admin/mirror';
import { CsvButton, DailyTable, OnlineBadge, PeriodFilter, dailyCsv, fmtDateTime, useNow, usePeriod } from '@/features/psi/admin/ui';
import { Section, Stat } from '@/features/psi/mentor/ui';
import { cn } from '@/lib/utils';

const TABS = [
  ['resumo', 'Resumo'], ['painel', 'Painel'], ['projetos', 'Projetos e etapas'], ['tarefas', 'Tarefas'], ['diario', 'Diário'], ['evolucao', 'Indicadores'],
  ['mapa', 'Meu Mapa'], ['sinais', 'Sinais'], ['mentoria', 'Mentoria'], ['historico', 'Linha do tempo'],
] as const;
type Tab = typeof TABS[number][0];
const PERIOD_TABS: Tab[] = ['resumo', 'historico'];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminUsuario() {
  const { id } = useParams();
  const valid = !!id && UUID.test(id);
  const { de, ate, params, set } = usePeriod();
  const tab: Tab = TABS.some(([k]) => k === params.get('aba')) ? (params.get('aba') as Tab) : 'resumo';
  const users = useUsersReport(de, ate);
  const daily = useDailyReport(de, ate, valid ? id : undefined);
  const now = useNow();
  const u = users.data?.find((x) => x.user_id === id);
  const names = useMemo(() => new Map(u ? [[u.user_id, u.nome]] : []), [u]);
  const back = <Link to={`/admin?de=${de}&ate=${ate}`} className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Todos os usuários</Link>;

  if (users.isLoading) return <p className="text-muted-foreground">Carregando…</p>;
  if (users.error) return <p className="psi-card text-destructive">Não foi possível carregar o relatório. Atualize a página.</p>;
  if (!valid || !u) return <div>{back}<p className="psi-card text-center font-semibold">Usuário não encontrado.</p></div>;

  const slug = u.nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'usuario';

  return (
    <div>
      {back}
      <PsiPageHeader eyebrow="Relatório individual" title={u.nome} description={`${u.email}${u.empresa ? ` · ${u.empresa}` : ''} · cadastro em ${fmtDateTime(u.criado_em)}`}
        action={<OnlineBadge online={isOnline(u.ultimo_sinal, now)} />} />
      <MirrorBanner nome={u.nome} />
      <nav aria-label="Áreas do usuário" className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" onClick={() => set('aba', k === 'resumo' ? '' : k)}
            className={cn('whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors', tab === k ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>{l}</button>
        ))}
      </nav>
      {PERIOD_TABS.includes(tab) && <div className="mb-6"><PeriodFilter de={de} ate={ate} set={set} /></div>}
      {tab === 'resumo' && (
        <>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Stat label="Último acesso" value={fmtDateTime(u.ultimo_acesso)} />
        <Stat label="Dias ativos no período" value={u.dias_ativos} />
        <Stat label="Tempo de uso no período" value={fmtDuration(Number(u.segundos_uso))} />
        <Stat label="Tarefas concluídas no período" value={u.tarefas_concluidas} />
        <Stat label="Tarefas pendentes hoje" value={u.tarefas_pendentes} />
        <Stat label="Tarefas atrasadas hoje" value={u.tarefas_atrasadas} tone="alerta" />
      </div>

        <Section title="Histórico diário">
          <div className="mb-4"><CsvButton label="Exportar relatório individual" filename={`relatorio_${slug}_${de}_a_${ate}.csv`} build={() => dailyCsv(daily.data ?? [], names)} /></div>
          {daily.error ? <p className="text-destructive">Não foi possível carregar.</p> : daily.isLoading ? <p className="text-muted-foreground">Carregando…</p> : <DailyTable rows={daily.data ?? []} />}
        </Section>
        </>
      )}
      {tab === 'painel' && <PainelTab userId={u.user_id} />}
      {tab === 'projetos' && <ProjetosTab userId={u.user_id} />}
      {tab === 'tarefas' && <TarefasTab userId={u.user_id} slug={slug} />}
      {tab === 'diario' && <DiarioTab userId={u.user_id} />}
      {tab === 'evolucao' && <EvolucaoTab userId={u.user_id} />}
      {tab === 'mapa' && <MapaTab userId={u.user_id} />}
      {tab === 'sinais' && <SinaisTab userId={u.user_id} />}
      {tab === 'mentoria' && <MentoriaTab userId={u.user_id} />}
      {tab === 'historico' && <TimelineTab userId={u.user_id} nome={u.nome} slug={slug} de={de} ate={ate} params={params} set={set} />}
    </div>
  );
}
