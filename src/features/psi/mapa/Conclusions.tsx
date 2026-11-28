import { useState } from 'react';
import { Check, Pencil, ThumbsDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Hypothesis } from './engine';
import type { Feedback, MapState } from './usePsiMap';

interface Props { hipoteses: Hypothesis[]; state: MapState; update: (fn: (s: MapState) => MapState) => void }

function Item({ h, fb, onChange }: { h: Hypothesis; fb: Feedback; onChange: (f: Feedback) => void }) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="rounded-xl border border-border p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">{h.titulo}</p>
      {editing ? (
        <Textarea className="mt-2 text-base" value={fb.texto ?? h.texto} onChange={(e) => onChange({ ...fb, texto: e.target.value })} aria-label="Editar conclusão" />
      ) : (
        <p className="mt-2 text-base">{fb.texto ?? h.texto}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" className={cn(fb.status === 'confirmo' && 'border-primary text-primary')} onClick={() => onChange({ ...fb, status: fb.status === 'confirmo' ? undefined : 'confirmo' })}><Check className="mr-1 h-4 w-4" />Faz sentido</Button>
        <Button size="sm" variant="outline" className={cn(fb.status === 'discordo' && 'border-psi-orange text-psi-orange')} onClick={() => onChange({ ...fb, status: fb.status === 'discordo' ? undefined : 'discordo' })}><ThumbsDown className="mr-1 h-4 w-4" />Não concordo</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(!editing)}><Pencil className="mr-1 h-4 w-4" />{editing ? 'Pronto' : 'Editar'}</Button>
      </div>
      <Textarea className="mt-3 text-sm" placeholder="Quer acrescentar algum contexto? Ex.: “Isso acontece mais no trabalho do que em casa.”"
        value={fb.contexto ?? ''} onChange={(e) => onChange({ ...fb, contexto: e.target.value })} aria-label="Acrescentar contexto" />
    </li>
  );
}

export function Conclusions({ hipoteses, state, update }: Props) {
  if (!hipoteses.length) return <p className="text-muted-foreground">Responda o questionário para ver as primeiras reflexões.</p>;
  return (
    <ul className="space-y-4">
      {hipoteses.map((h) => (
        <Item key={h.id} h={h} fb={state.feedback[h.id] ?? {}}
          onChange={(f) => update((s) => ({ ...s, feedback: { ...s.feedback, [h.id]: f } }))} />
      ))}
    </ul>
  );
}
