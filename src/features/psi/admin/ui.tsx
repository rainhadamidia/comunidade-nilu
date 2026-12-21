import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { downloadBlob } from '@/lib/download';
import { cn } from '@/lib/utils';
import type { ActivityRow, DailyRow } from './api';
import { dayInSaoPaulo, defaultPeriod, fmtDuration, isDay, toCsv } from './engine';

export const fmtDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const fmtDateTime = (iso: string | null) => iso
  ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Nunca';

export const TIPO_LABEL: Record<string, string> = {
  tarefa_criada: 'Tarefa criada', tarefa_concluida: 'Tarefa concluída', tarefa_atualizada: 'Tarefa atualizada',
  diario: 'Diário de Bordo', indicador: 'Indicador', projeto_criado: 'Projeto criado', mapa_concluido: 'Meu Mapa',
};

/** Período do relatório, guardado no endereço da página. */
export function usePeriod() {
  const [params, setParams] = useSearchParams();
  const def = defaultPeriod(new Date());
  let de = isDay(params.get('de')) ? params.get('de')! : def.de;
  let ate = isDay(params.get('ate')) ? params.get('ate')! : def.ate;
  if (de > ate) [de, ate] = [ate, de];
  const set = (k: string, v: string) => setParams((p) => { v ? p.set(k, v) : p.delete(k); return p; }, { replace: true });
  return { de, ate, params, set };
}

export function PeriodFilter({ de, ate, set }: { de: string; ate: string; set: (k: string, v: string) => void }) {
  const today = dayInSaoPaulo(new Date());
  const preset = (days: number) => { set('de', dayInSaoPaulo(new Date(Date.now() - (days - 1) * 86_400_000))); set('ate', today); };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-sm text-muted-foreground">De
        <Input type="date" value={de} max={ate} onChange={(e) => set('de', e.target.value)} className="mt-1 h-11 w-44" /></label>
      <label className="text-sm text-muted-foreground">Até
        <Input type="date" value={ate} min={de} max={today} onChange={(e) => set('ate', e.target.value)} className="mt-1 h-11 w-44" /></label>
      <div className="flex gap-2">
        {[7, 30, 90].map((d) => (
          <button key={d} type="button" onClick={() => preset(d)} className="h-11 rounded-full border border-border px-4 text-sm text-muted-foreground hover:border-primary hover:text-primary">{d} dias</button>
        ))}
      </div>
    </div>
  );
}

/** Botão de exportação: `build` devolve cabeçalhos e linhas; avisa se a leitura falhar. */
export function CsvButton({ label, filename, build }: { label: string; filename: string; build: () => Promise<{ headers: string[]; rows: (string | number | null)[][] }> | { headers: string[]; rows: (string | number | null)[][] } }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const { headers, rows } = await build();
      downloadBlob(new Blob([toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' }), filename);
    } catch {
      toast.error('Não foi possível gerar o relatório. Tente novamente.');
    } finally { setBusy(false); }
  };
  return <Button type="button" variant="outline" onClick={run} disabled={busy} className="h-11"><Download className="mr-2 h-4 w-4" />{busy ? 'Gerando…' : label}</Button>;
}

export function OnlineBadge({ online }: { online: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold', online ? 'border-primary/50 text-primary' : 'border-border text-muted-foreground')}>
      <span className={cn('h-2 w-2 rounded-full', online ? 'bg-primary animate-pulse' : 'bg-muted-foreground/50')} />{online ? 'Online' : 'Offline'}
    </span>
  );
}

/** Relógio que faz a tela reavaliar quem está online entre uma leitura e outra. */
export function useNow(everyMs = 10_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), everyMs); return () => window.clearInterval(t); }, [everyMs]);
  return now;
}

export function DailyTable({ rows, names }: { rows: DailyRow[]; names?: Map<string, string> }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">Nenhuma atividade neste período.</p>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader><TableRow>
          <TableHead>Dia</TableHead>{names && <TableHead>Usuário</TableHead>}
          <TableHead className="text-right">Tempo de uso</TableHead><TableHead className="text-right">Tarefas concluídas</TableHead><TableHead className="text-right">Atividades</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={`${r.dia}-${r.user_id}`}>
              <TableCell className="whitespace-nowrap">{fmtDay(r.dia)}</TableCell>
              {names && <TableCell><Link to={`/admin/usuarios/${r.user_id}`} className="font-medium hover:text-primary">{names.get(r.user_id) ?? 'Usuário removido'}</Link></TableCell>}
              <TableCell className="text-right whitespace-nowrap">{fmtDuration(Number(r.segundos_uso))}</TableCell>
              <TableCell className="text-right">{r.tarefas_concluidas}</TableCell>
              <TableCell className="text-right">{r.atividades}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function ActivityList({ rows, names }: { rows: ActivityRow[]; names?: Map<string, string> }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">Nenhuma atividade registrada neste período.</p>;
  return (
    <ul className="divide-y divide-border">
      {rows.map((a) => (
        <li key={a.id} className="flex flex-col gap-1 py-3 text-sm md:flex-row md:items-center md:gap-4">
          <span className="w-40 shrink-0 text-muted-foreground">{fmtDateTime(a.created_at)}</span>
          <span className="w-36 shrink-0 font-semibold text-primary">{TIPO_LABEL[a.tipo] ?? a.tipo}</span>
          <span className="min-w-0 flex-1 break-words">{a.descricao}</span>
          {names && <span className="shrink-0 text-muted-foreground">{names.get(a.user_id) ?? 'Usuário removido'}</span>}
        </li>
      ))}
    </ul>
  );
}

export const dailyCsv = (rows: DailyRow[], names: Map<string, string>) => ({
  headers: ['Dia', 'Usuário', 'Tempo de uso (min)', 'Tarefas concluídas', 'Atividades'],
  rows: rows.map((r) => [r.dia, names.get(r.user_id) ?? '', Math.round(Number(r.segundos_uso) / 60), r.tarefas_concluidas, r.atividades]),
});
export const activitiesCsv = (rows: ActivityRow[], names: Map<string, string>) => ({
  headers: ['Data e hora', 'Usuário', 'Tipo', 'Descrição'],
  rows: rows.map((a) => [fmtDateTime(a.created_at), names.get(a.user_id) ?? '', TIPO_LABEL[a.tipo] ?? a.tipo, a.descricao]),
});
