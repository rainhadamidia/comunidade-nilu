import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { RECENT_LIMIT, fetchActivities, useActivities, useDailyReport, useUserTasks, useUsersReport } from '@/features/psi/admin/api';
import { SITUATION_LABEL, dayInSaoPaulo, fmtDuration, isOnline, taskSituation } from '@/features/psi/admin/engine';
import { ActivityList, CsvButton, DailyTable, OnlineBadge, PeriodFilter, activitiesCsv, dailyCsv, fmtDateTime, fmtDay, useNow, usePeriod } from '@/features/psi/admin/ui';
import { Section, Stat } from '@/features/psi/mentor/ui';
import { cn } from '@/lib/utils';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminUsuario() {
  const { id } = useParams();
  const valid = !!id && UUID.test(id);
  const { de, ate, set } = usePeriod();
  const users = useUsersReport(de, ate);
  const daily = useDailyReport(de, ate, valid ? id : undefined);
  const acts = useActivities(de, ate, valid ? id : undefined);
  const tasks = useUserTasks(valid ? id : undefined);
  const now = useNow();
  const u = users.data?.find((x) => x.user_id === id);
  const names = useMemo(() => new Map(u ? [[u.user_id, u.nome]] : []), [u]);
  const today = dayInSaoPaulo(new Date(now));
  const back = <Link to={`/admin?de=${de}&ate=${ate}`} className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Todos os usuários</Link>;

  if (users.isLoading) return <p className="text-muted-foreground">Carregando…</p>;
  if (users.error) return <p className="psi-card text-destructive">Não foi possível carregar o relatório. Atualize a página.</p>;
  if (!valid || !u) return <div>{back}<p className="psi-card text-center font-semibold">Usuário não encontrado.</p></div>;

  const slug = u.nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'usuario';
  const list = tasks.data ?? [];

  return (
    <div>
      {back}
      <PsiPageHeader eyebrow="Relatório individual" title={u.nome} description={`${u.email}${u.empresa ? ` · ${u.empresa}` : ''} · cadastro em ${fmtDateTime(u.criado_em)}`}
        action={<OnlineBadge online={isOnline(u.ultimo_sinal, now)} />} />
      <div className="mb-6"><PeriodFilter de={de} ate={ate} set={set} /></div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Stat label="Último acesso" value={fmtDateTime(u.ultimo_acesso)} />
        <Stat label="Dias ativos no período" value={u.dias_ativos} />
        <Stat label="Tempo de uso no período" value={fmtDuration(Number(u.segundos_uso))} />
        <Stat label="Tarefas concluídas no período" value={u.tarefas_concluidas} />
        <Stat label="Tarefas pendentes hoje" value={u.tarefas_pendentes} />
        <Stat label="Tarefas atrasadas hoje" value={u.tarefas_atrasadas} tone="alerta" />
      </div>

      <div className="space-y-6">
        <Section title="Histórico diário">
          <div className="mb-4"><CsvButton label="Exportar relatório individual" filename={`relatorio_${slug}_${de}_a_${ate}.csv`} build={() => dailyCsv(daily.data ?? [], names)} /></div>
          {daily.error ? <p className="text-destructive">Não foi possível carregar.</p> : daily.isLoading ? <p className="text-muted-foreground">Carregando…</p> : <DailyTable rows={daily.data ?? []} />}
        </Section>

        <Section title="Tarefas">
          <div className="mb-4"><CsvButton label="Exportar tarefas" filename={`tarefas_${slug}.csv`} build={() => ({
            headers: ['Tarefa', 'Situação', 'Prazo', 'Criada em', 'Última mudança'],
            rows: list.map((t) => [t.nome, SITUATION_LABEL[taskSituation(t.status, t.prazo, today)], t.prazo ? fmtDay(t.prazo) : '', fmtDateTime(t.created_at), t.status_changed_at ? fmtDateTime(t.status_changed_at) : '']),
          })} /></div>
          {tasks.error ? <p className="text-destructive">Não foi possível carregar.</p> : tasks.isLoading ? <p className="text-muted-foreground">Carregando…</p>
            : !list.length ? <p className="text-sm text-muted-foreground">Este usuário ainda não tem tarefas.</p> : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow><TableHead>Tarefa</TableHead><TableHead>Situação</TableHead><TableHead>Prazo</TableHead><TableHead>Criada em</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {list.map((t) => {
                      const s = taskSituation(t.status, t.prazo, today);
                      return (
                        <TableRow key={t.id}>
                          <TableCell className="font-medium">{t.nome}</TableCell>
                          <TableCell className={cn('whitespace-nowrap', s === 'atrasada' && 'font-bold text-accent', s === 'concluida' && 'text-primary')}>{SITUATION_LABEL[s]}</TableCell>
                          <TableCell className="whitespace-nowrap">{t.prazo ? fmtDay(t.prazo) : '—'}</TableCell>
                          <TableCell className="whitespace-nowrap">{fmtDateTime(t.created_at)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
        </Section>

        <Section title="Atividades registradas">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <CsvButton label="Exportar atividades" filename={`atividades_${slug}_${de}_a_${ate}.csv`} build={async () => activitiesCsv(await fetchActivities(de, ate, u.user_id), names)} />
            {(acts.data?.length ?? 0) >= RECENT_LIMIT && <p className="text-sm text-muted-foreground">Mostrando as {RECENT_LIMIT} mais recentes. A exportação traz todas.</p>}
          </div>
          {acts.error ? <p className="text-destructive">Não foi possível carregar.</p> : acts.isLoading ? <p className="text-muted-foreground">Carregando…</p> : <ActivityList rows={acts.data ?? []} />}
        </Section>
      </div>
    </div>
  );
}
