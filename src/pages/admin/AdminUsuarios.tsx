import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { useUsersReport } from '@/features/psi/admin/api';
import { fmtDuration, isOnline } from '@/features/psi/admin/engine';
import { CsvButton, OnlineBadge, PeriodFilter, fmtDateTime, useNow, usePeriod } from '@/features/psi/admin/ui';
import { Stat } from '@/features/psi/mentor/ui';
import { cn } from '@/lib/utils';

export default function AdminUsuarios() {
  const { de, ate, params, set } = usePeriod();
  const q = params.get('q') ?? '';
  const situacao = params.get('situacao') ?? 'todos';
  const { data, isLoading, error } = useUsersReport(de, ate);
  const now = useNow();

  const all = useMemo(() => (data ?? []).map((u) => ({ ...u, online: isOnline(u.ultimo_sinal, now) })), [data, now]);
  const rows = useMemo(() => all
    .filter((u) => (situacao === 'todos' || (situacao === 'online') === u.online) && `${u.nome} ${u.email} ${u.empresa ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.nome.localeCompare(b.nome)), [all, q, situacao]);
  const sum = (k: 'tarefas_concluidas' | 'tarefas_pendentes' | 'tarefas_atrasadas' | 'segundos_uso') => all.reduce((s, u) => s + Number(u[k]), 0);

  return (
    <div>
      <PsiPageHeader eyebrow="Painel administrativo" title="Usuários" description="Quem está usando o app, por quanto tempo e como andam as tarefas."
        action={<CsvButton label="Exportar relatório geral" filename={`relatorio-geral_${de}_a_${ate}.csv`} build={() => ({
          headers: ['Nome', 'E-mail', 'Empresa', 'Cadastro', 'Situação', 'Último acesso', 'Dias ativos', 'Tempo de uso (min)', 'Tarefas concluídas', 'Tarefas pendentes', 'Tarefas atrasadas', 'Encerradas sem concluir', 'Atividades'],
          rows: rows.map((u) => [u.nome, u.email, u.empresa, fmtDateTime(u.criado_em), u.online ? 'Online' : 'Offline', fmtDateTime(u.ultimo_acesso), u.dias_ativos,
            Math.round(Number(u.segundos_uso) / 60), u.tarefas_concluidas, u.tarefas_pendentes, u.tarefas_atrasadas, u.tarefas_nao_concluidas, u.atividades]),
        })} />} />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Usuários" value={all.length} />
        <Stat label="Online agora" value={all.filter((u) => u.online).length} />
        <Stat label="Tarefas concluídas" value={sum('tarefas_concluidas')} />
        <Stat label="Tarefas pendentes" value={sum('tarefas_pendentes')} />
        <Stat label="Tarefas atrasadas" value={sum('tarefas_atrasadas')} tone="alerta" />
      </div>

      <div className="mb-5 flex flex-col gap-4">
        <PeriodFilter de={de} ate={ate} set={set} />
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1"><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome, e-mail ou empresa" aria-label="Buscar usuário" value={q} onChange={(e) => set('q', e.target.value)} className="h-11 pl-9" /></div>
          <div className="flex gap-2">
            {(['todos', 'online', 'offline'] as const).map((s) => (
              <button key={s} type="button" onClick={() => set('situacao', s === 'todos' ? '' : s)}
                className={cn('rounded-full border px-3 py-1.5 text-sm capitalize', situacao === s ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground')}>{s}</button>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Tempo de uso, dias ativos e tarefas concluídas seguem o período escolhido. Pendentes e atrasadas mostram a situação de hoje. Tempo total no período: <strong className="text-foreground">{fmtDuration(sum('segundos_uso'))}</strong>.</p>
      </div>

      {error ? <p className="psi-card text-destructive">Não foi possível carregar os usuários. Atualize a página.</p>
        : isLoading ? <p className="text-muted-foreground">Carregando…</p>
        : !rows.length ? <p className="psi-card text-center font-semibold">Nenhum usuário com esses filtros.</p> : (
          <div className="psi-card overflow-x-auto !p-2">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Usuário</TableHead><TableHead>Situação</TableHead><TableHead>Último acesso</TableHead>
                <TableHead className="text-right">Dias ativos</TableHead><TableHead className="text-right">Tempo de uso</TableHead>
                <TableHead className="text-right">Concluídas</TableHead><TableHead className="text-right">Pendentes</TableHead><TableHead className="text-right">Atrasadas</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {rows.map((u) => (
                  <TableRow key={u.user_id}>
                    <TableCell className="max-w-[210px]"><Link to={`/admin/usuarios/${u.user_id}?de=${de}&ate=${ate}`} className="block truncate font-semibold hover:text-primary" title={u.nome}>{u.nome}</Link>
                      <p className="truncate text-sm text-muted-foreground" title={u.email}>{u.email}</p></TableCell>
                    <TableCell><OnlineBadge online={u.online} /></TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDateTime(u.ultimo_acesso)}</TableCell>
                    <TableCell className="text-right">{u.dias_ativos}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">{fmtDuration(Number(u.segundos_uso))}</TableCell>
                    <TableCell className="text-right">{u.tarefas_concluidas}</TableCell>
                    <TableCell className="text-right">{u.tarefas_pendentes}</TableCell>
                    <TableCell className={cn('text-right', u.tarefas_atrasadas > 0 && 'font-bold text-accent')}>{u.tarefas_atrasadas}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
    </div>
  );
}
