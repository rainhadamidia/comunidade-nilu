import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Alert, PStatus } from './engine';

export const STATUS_LABEL: Record<PStatus, { label: string; tone: string }> = {
  em_dia: { label: 'Em dia', tone: 'border-primary/50 text-primary' },
  atencao: { label: 'Precisa de atenção', tone: 'border-accent text-accent' },
  sem_atividade: { label: 'Sem atividade', tone: 'border-destructive text-destructive' },
  pendente: { label: 'Aguardando autorização', tone: 'border-border text-muted-foreground' },
};

export function StatusBadge({ status }: { status: PStatus }) {
  const s = STATUS_LABEL[status];
  return <span className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', s.tone)}>{s.label}</span>;
}

export function AlertList({ alerts }: { alerts: Alert[] }) {
  if (!alerts.length) return <p className="text-sm text-muted-foreground">Nenhum alerta.</p>;
  return (
    <ul className="space-y-1.5">
      {alerts.map((a) => (
        <li key={a.id} className={cn('flex items-start gap-2 text-sm', a.nivel === 'alto' ? 'text-destructive' : 'text-accent')}>
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{a.texto}
        </li>
      ))}
    </ul>
  );
}

export function Stat({ label, value, tone }: { label: string; value: number | string; tone?: 'alerta' }) {
  return (
    <div className="psi-card !p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-3xl font-extrabold', tone === 'alerta' && value ? 'text-accent' : '')}>{value}</p>
    </div>
  );
}

export const fmtDate = (iso: string | null, withTime = false) => {
  if (!iso) return '—';
  const d = iso.length <= 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return d.toLocaleDateString('pt-BR', withTime ? { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric' });
};

export function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('psi-card', className)}>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}
