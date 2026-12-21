import { useMemo } from 'react';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { RECENT_LIMIT, fetchActivities, useActivities, useDailyReport, useUsersReport } from '@/features/psi/admin/api';
import { ActivityList, CsvButton, DailyTable, PeriodFilter, activitiesCsv, dailyCsv, usePeriod } from '@/features/psi/admin/ui';
import { Section } from '@/features/psi/mentor/ui';

export default function AdminHistorico() {
  const { de, ate, params, set } = usePeriod();
  const usuario = params.get('usuario') ?? '';
  const users = useUsersReport(de, ate);
  const daily = useDailyReport(de, ate, usuario || undefined);
  const acts = useActivities(de, ate, usuario || undefined);
  const names = useMemo(() => new Map((users.data ?? []).map((u) => [u.user_id, u.nome])), [users.data]);
  const failed = daily.error || acts.error || users.error;

  return (
    <div>
      <PsiPageHeader eyebrow="Painel administrativo" title="Histórico diário" description="O que foi feito em cada dia: tempo de uso, tarefas concluídas e atividades registradas." />
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <PeriodFilter de={de} ate={ate} set={set} />
        <label className="text-sm text-muted-foreground">Usuário
          <select value={usuario} onChange={(e) => set('usuario', e.target.value)} className="mt-1 block h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground">
            <option value="">Todos</option>
            {(users.data ?? []).map((u) => <option key={u.user_id} value={u.user_id}>{u.nome}</option>)}
          </select></label>
      </div>
      {failed ? <p className="psi-card text-destructive">Não foi possível carregar o histórico. Atualize a página.</p> : (
        <div className="space-y-6">
          <Section title="Resumo por dia">
            <div className="mb-4"><CsvButton label="Exportar resumo diário" filename={`historico-diario_${de}_a_${ate}.csv`} build={() => dailyCsv(daily.data ?? [], names)} /></div>
            {daily.isLoading ? <p className="text-muted-foreground">Carregando…</p> : <DailyTable rows={daily.data ?? []} names={names} />}
          </Section>
          <Section title="Atividades registradas">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <CsvButton label="Exportar atividades" filename={`atividades_${de}_a_${ate}.csv`} build={async () => activitiesCsv(await fetchActivities(de, ate, usuario || undefined), names)} />
              {(acts.data?.length ?? 0) >= RECENT_LIMIT && <p className="text-sm text-muted-foreground">Mostrando as {RECENT_LIMIT} mais recentes. A exportação traz todas.</p>}
            </div>
            {acts.isLoading ? <p className="text-muted-foreground">Carregando…</p> : <ActivityList rows={acts.data ?? []} names={names} />}
          </Section>
        </div>
      )}
    </div>
  );
}
