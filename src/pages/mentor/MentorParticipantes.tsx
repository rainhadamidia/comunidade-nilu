import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { PsiProgress } from '@/features/psi/components/PsiProgress';
import { useMentorOverview } from '@/features/psi/mentor/api';
import type { PStatus } from '@/features/psi/mentor/engine';
import { STATUS_LABEL, StatusBadge, fmtDate } from '@/features/psi/mentor/ui';
import { cn } from '@/lib/utils';
import { InviteForm } from './MentorDashboard';

const SORTS = { alertas: 'Mais alertas', nome: 'Nome', atividade: 'Última atividade', progresso: 'Progresso', sessao: 'Próxima sessão' } as const;
type Sort = keyof typeof SORTS;

export default function MentorParticipantes() {
  const { user } = useAuth();
  const { data, isLoading } = useMentorOverview(user?.id);
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = (params.get('status') ?? 'todos') as PStatus | 'todos';
  const sort = (params.get('ordem') ?? 'alertas') as Sort;
  const set = (k: string, v: string) => setParams((p) => { v ? p.set(k, v) : p.delete(k); return p; }, { replace: true });

  const rows = useMemo(() => {
    const list = (data?.participants ?? []).filter((p) => (status === 'todos' || p.status === status)
      && `${p.nome} ${p.email} ${p.mainProject?.nome ?? ''}`.toLowerCase().includes(q.toLowerCase()));
    const by: Record<Sort, (a: typeof list[0], b: typeof list[0]) => number> = {
      alertas: (a, b) => b.alerts.length - a.alerts.length,
      nome: (a, b) => a.nome.localeCompare(b.nome),
      atividade: (a, b) => (b.last ?? '').localeCompare(a.last ?? ''),
      progresso: (a, b) => b.progresso - a.progresso,
      sessao: (a, b) => (a.nextSession ?? '9').localeCompare(b.nextSession ?? '9'),
    };
    return [...list].sort(by[sort]);
  }, [data, q, status, sort]);

  return (
    <div>
      <PsiPageHeader eyebrow="Ambiente do mentor" title="Participantes" description="Busque, filtre e abra o perfil completo de cada participante." />
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1"><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome, e-mail ou projeto" aria-label="Buscar participante" value={q} onChange={(e) => set('q', e.target.value)} className="h-11 pl-9" /></div>
        <div className="flex flex-wrap gap-2">
          {(['todos', 'em_dia', 'atencao', 'sem_atividade'] as const).map((s) => (
            <button key={s} type="button" onClick={() => set('status', s === 'todos' ? '' : s)}
              className={cn('rounded-full border px-3 py-1.5 text-sm', status === s ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground')}>
              {s === 'todos' ? 'Todos' : STATUS_LABEL[s].label}</button>
          ))}
        </div>
        <select aria-label="Ordenar" value={sort} onChange={(e) => set('ordem', e.target.value)} className="h-11 rounded-md border border-input bg-background px-3 text-sm">
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {isLoading ? <p className="text-muted-foreground">Carregando…</p> : !rows.length ? (
        <div className="psi-card text-center">
          <p className="font-semibold">{data?.participants.length ? 'Nenhum participante com esses filtros.' : 'Você ainda não acompanha nenhum participante.'}</p>
          {!data?.participants.length && <div className="mx-auto mt-4 max-w-md"><InviteForm /></div>}
        </div>
      ) : (
        <div className="psi-card overflow-x-auto !p-0">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
              <tr>{['Nome', 'Projeto principal', 'Progresso', 'Última atividade', 'Próxima sessão', 'Status', 'Alertas'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3"><Link to={`/mentor/participantes/${p.id}`} className="font-semibold hover:text-primary">{p.nome}</Link><p className="text-xs text-muted-foreground">{p.email}</p></td>
                  <td className="px-4 py-3">{p.mainProject?.nome ?? <span className="text-muted-foreground">Sem projeto</span>}</td>
                  <td className="w-40 px-4 py-3"><PsiProgress value={p.progresso} label="" /></td>
                  <td className="px-4 py-3">{fmtDate(p.last)}</td>
                  <td className="px-4 py-3">{fmtDate(p.nextSession, true)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3">{p.alerts.length ? <span className="font-semibold text-accent">{p.alerts.length}</span> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
