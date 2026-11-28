import { ArrowDownRight, ArrowRight, ArrowUpRight, Trash2 } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Indicator, IndRecord } from './api';
import { FREQ, TREND_TXT } from './content';
import { fmtNum, indicatorStats } from './engine';

const Bar = ({ label, value, max, text, strong }: { label: string; value: number; max: number; text: string; strong?: boolean }) => (
  <div className="grid grid-cols-[88px_1fr_auto] items-center gap-2 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <div className="h-3 rounded-full bg-muted"><div className={cn('h-3 rounded-full', strong ? 'psi-gradient-bg' : 'bg-foreground/30')} style={{ width: `${max ? Math.min(100, (Math.abs(value) / max) * 100) : 0}%` }} /></div>
    <span className={cn('tabular-nums', strong && 'font-bold')}>{text}</span>
  </div>
);

export function IndicatorCard({ ind, records, projectName, onRecord, onRemove }: { ind: Indicator; records: IndRecord[]; projectName?: string; onRecord: () => void; onRemove: () => void }) {
  const s = indicatorStats(ind, records);
  const max = Math.max(ind.meta, ind.valor_inicial, s.atual);
  const Icon = s.tendencia === 'subindo' ? ArrowUpRight : s.tendencia === 'caindo' ? ArrowDownRight : ArrowRight;
  const data = [{ data: 'Início', valor: ind.valor_inicial }, ...records.map((r) => ({ data: new Date(r.data + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }), valor: r.valor }))];

  return (
    <article className="psi-card flex flex-col gap-4" aria-label={`Indicador ${ind.nome}`}>
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{ind.nome}</h3>
          <p className="text-sm text-muted-foreground">{ind.mede || ind.descricao}{projectName ? ` · ${projectName}` : ''} · {FREQ[ind.frequencia]}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label={`Excluir ${ind.nome}`} onClick={onRemove}><Trash2 className="h-4 w-4" /></Button>
      </header>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-3xl font-extrabold tabular-nums">{fmtNum(s.atual, ind.unidade)}</p>
          <p className="text-sm text-muted-foreground">{s.atingida ? 'Meta alcançada! 🎉' : `Faltam ${fmtNum(s.falta, ind.unidade)} para a meta`}</p>
        </div>
        <p className="text-4xl font-extrabold text-primary tabular-nums">{s.progresso}%</p>
      </div>
      <div className="space-y-2">
        <Bar label="Início" value={ind.valor_inicial} max={max} text={fmtNum(ind.valor_inicial, ind.unidade)} />
        <Bar label="Agora" value={s.atual} max={max} text={fmtNum(s.atual, ind.unidade)} strong />
        <Bar label="Meta" value={ind.meta} max={max} text={fmtNum(ind.meta, ind.unidade)} />
      </div>
      <p className={cn('inline-flex items-center gap-1 text-sm font-semibold', s.tendencia === 'subindo' ? 'text-primary' : s.tendencia === 'caindo' ? 'text-destructive' : 'text-muted-foreground')}>
        <Icon className="h-4 w-4" />{TREND_TXT[s.tendencia]}{s.anterior !== null && s.tendencia !== 'estavel' ? ` (antes: ${fmtNum(s.anterior, ind.unidade)})` : ''}
      </p>
      {records.length > 0 && (
        <figure>
          <figcaption className="mb-1 text-xs text-muted-foreground">Histórico — a linha tracejada é a meta</figcaption>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="data" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} domain={[0, Math.ceil(max * 1.1)]} tickFormatter={(v: number) => v.toLocaleString('pt-BR', { notation: 'compact' })} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} formatter={(v: number) => fmtNum(v, ind.unidade)} />
                <ReferenceLine y={ind.meta} stroke="hsl(var(--primary))" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="valor" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}
      <Button onClick={onRecord} className="psi-gradient-bg mt-auto font-bold text-primary-foreground">REGISTRAR RESULTADO</Button>
    </article>
  );
}
