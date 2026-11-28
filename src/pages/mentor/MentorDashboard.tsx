import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { todayISO } from '@/features/psi/acoes/engine';
import { useMentorMutations, useMentorOverview } from '@/features/psi/mentor/api';
import { INACTIVE_DAYS, overdueTasks } from '@/features/psi/mentor/engine';
import { AlertList, Section, Stat, fmtDate } from '@/features/psi/mentor/ui';

const INVITE_MSG: Record<string, string> = {
  ok: 'Convite enviado. O participante precisa autorizar no PSI dele.',
  nao_encontrado: 'Nenhum participante com esse e-mail. Peça que crie a conta primeiro.',
  proprio: 'Esse é o seu próprio e-mail.',
};

export function InviteForm() {
  const [email, setEmail] = useState('');
  const { invite } = useMentorMutations();
  return (
    <form className="flex flex-col gap-2 sm:flex-row" onSubmit={async (e) => {
      e.preventDefault();
      try { const r = await invite.mutateAsync(email); (r === 'ok' ? toast.success : toast.error)(INVITE_MSG[r] ?? r); if (r === 'ok') setEmail(''); }
      catch { toast.error('Não foi possível enviar o convite.'); }
    }}>
      <Input type="email" required placeholder="email@participante.com" aria-label="E-mail do participante" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
      <Button type="submit" disabled={invite.isPending} className="h-11"><UserPlus className="mr-1 h-4 w-4" />Convidar</Button>
    </form>
  );
}

export default function MentorDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useMentorOverview(user?.id);
  const ps = data?.participants ?? [];
  const today = todayISO();
  const allTasks = ps.flatMap((p) => p.tasks);
  const semAtividade = ps.filter((p) => p.status === 'sem_atividade');
  const proximas = ps.filter((p) => p.nextSession).sort((a, b) => a.nextSession!.localeCompare(b.nextSession!));
  const comAlerta = ps.filter((p) => p.alerts.some((a) => a.nivel === 'alto'));
  const emRisco = ps.filter((p) => p.alerts.some((a) => a.id === 'estagnado'));

  return (
    <div className="space-y-6">
      <PsiPageHeader eyebrow="Ambiente do mentor" title="Onde você precisa atuar" description="Uma visão rápida de todos os participantes que autorizaram seu acompanhamento." />
      {isLoading ? <p className="text-muted-foreground">Carregando…</p> : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Participantes" value={ps.length} />
            <Stat label="Ativos" value={ps.length - semAtividade.length} />
            <Stat label="Com projeto em andamento" value={ps.filter((p) => p.mainProject?.status === 'active').length} />
            <Stat label={`Sem atividade (${INACTIVE_DAYS}+ dias)`} value={semAtividade.length} tone="alerta" />
            <Stat label="Tarefas atrasadas" value={overdueTasks(allTasks, today).length} tone="alerta" />
            <Stat label="Tarefas concluídas" value={allTasks.filter((t) => t.status === 'concluida').length} />
            <Stat label="Projetos em risco" value={emRisco.length} tone="alerta" />
            <Stat label="Convites pendentes" value={data?.pending ?? 0} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Alertas importantes">
              {comAlerta.length ? (
                <ul className="divide-y divide-border">
                  {comAlerta.map((p) => (
                    <li key={p.id} className="py-3 first:pt-0">
                      <Link to={`/mentor/participantes/${p.id}`} className="font-semibold hover:text-primary">{p.nome}</Link>
                      <div className="mt-1"><AlertList alerts={p.alerts.filter((a) => a.nivel === 'alto')} /></div>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">Tudo em ordem por aqui.</p>}
            </Section>
            <Section title="Próximas sessões">
              {proximas.length ? (
                <ul className="space-y-3">
                  {proximas.slice(0, 6).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3">
                      <Link to={`/mentor/participantes/${p.id}?aba=briefing`} className="font-semibold hover:text-primary">{p.nome}</Link>
                      <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarClock className="h-4 w-4 text-primary" />{fmtDate(p.nextSession, true)}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">Nenhuma sessão marcada. Marque a próxima ao registrar uma sessão.</p>}
            </Section>
            <Section title="Projetos em risco de estagnação">
              {emRisco.length ? (
                <ul className="space-y-2">{emRisco.map((p) => <li key={p.id}><Link to={`/mentor/participantes/${p.id}?aba=projeto`} className="hover:text-primary"><strong>{p.nome}</strong> — {p.mainProject?.nome}</Link></li>)}</ul>
              ) : <p className="text-sm text-muted-foreground">Nenhum projeto parado.</p>}
            </Section>
            <Section title="Sem atividade recente">
              {semAtividade.length ? (
                <ul className="space-y-2">{semAtividade.map((p) => <li key={p.id} className="flex justify-between gap-3"><Link to={`/mentor/participantes/${p.id}`} className="font-semibold hover:text-primary">{p.nome}</Link><span className="text-sm text-muted-foreground">Última: {fmtDate(p.last)}</span></li>)}</ul>
              ) : <p className="text-sm text-muted-foreground">Todos ativos nos últimos {INACTIVE_DAYS} dias.</p>}
            </Section>
          </div>

          <Section title="Convidar participante">
            <p className="mb-3 text-sm text-muted-foreground">Você só vê os dados de quem aceitar o convite. O diário é visto apenas se o participante permitir.</p>
            <InviteForm />
          </Section>
        </>
      )}
    </div>
  );
}
