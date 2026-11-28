import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/contexts/AuthContext';
import { useAnswerMentor, useMyMentors } from './api';

/** Participante autoriza (ou não) o mentor e decide se compartilha o diário. */
export function MentorConsent() {
  const { user } = useAuth();
  const { data } = useMyMentors(user?.id);
  const answer = useAnswerMentor();
  if (!data?.length) return null;
  return (
    <section className="psi-card space-y-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" />Meu mentor</h2>
      {data.map((l) => l.status === 'pendente' ? (
        <div key={l.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p><strong>{l.mentor_name}</strong> quer acompanhar seu mapa, projeto, ações e evolução.</p>
          <div className="flex gap-2">
            <Button onClick={() => answer.mutate({ id: l.id, status: 'ativo' })}>Autorizar</Button>
            <Button variant="outline" onClick={() => answer.mutate({ id: l.id, status: 'recusado' })}>Recusar</Button>
          </div>
        </div>
      ) : (
        <div key={l.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p><strong>{l.mentor_name}</strong> acompanha sua jornada.</p>
          <label className="flex items-center gap-3 text-sm">
            <Switch checked={l.compartilha_diario} onCheckedChange={(v) => answer.mutate({ id: l.id, compartilha_diario: v })} aria-label="Compartilhar Diário de Bordo" />
            Compartilhar meu Diário de Bordo
          </label>
        </div>
      ))}
    </section>
  );
}
