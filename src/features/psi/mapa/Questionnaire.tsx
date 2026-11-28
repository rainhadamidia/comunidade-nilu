import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { PsiProgress } from '../components/PsiProgress';
import { QUESTIONS, SCALE } from './content';
import { HelpBox } from './HelpBox';
import { SaveIndicator } from './SaveIndicator';
import type { MapState, SaveStatus } from './usePsiMap';

interface Props { state: MapState; update: (fn: (s: MapState) => MapState) => void; status: SaveStatus; onFinish: () => void; onExit: () => void }

export function Questionnaire({ state, update, status, onFinish, onExit }: Props) {
  const i = Math.min(state.current_index, QUESTIONS.length - 1);
  const q = QUESTIONS[i];
  const value = state.answers[q.id];
  const last = i === QUESTIONS.length - 1;
  const go = (to: number) => update((s) => ({ ...s, current_index: to }));
  const answer = (v: number | string) => update((s) => ({ ...s, answers: { ...s.answers, [q.id]: v } }));

  const next = () => {
    if (last) { update((s) => ({ ...s, completed_at: s.completed_at ?? new Date().toISOString() })); onFinish(); }
    else go(i + 1);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 flex items-center justify-between gap-4">
        <button onClick={onExit} className="text-sm font-semibold text-muted-foreground hover:text-foreground">Continuar depois</button>
        <SaveIndicator status={status} />
      </div>
      <PsiProgress value={Math.round((i / QUESTIONS.length) * 100)} label={`Pergunta ${i + 1} de ${QUESTIONS.length}`} />

      <section key={q.id} className="psi-card mt-8 animate-fade-in">
        <h2 className="text-2xl md:text-3xl font-bold leading-snug">{q.texto}</h2>
        <HelpBox help={q.help} />

        {q.type === 'scale' ? (
          <div className="mt-6 grid gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Resposta">
            {SCALE.map((opt) => (
              <button key={opt.value} type="button" role="radio" aria-checked={value === opt.value}
                onClick={() => { answer(opt.value); if (!last) setTimeout(() => go(i + 1), 250); }}
                className={cn('rounded-xl border px-3 py-4 text-base font-semibold transition-all',
                  value === opt.value ? 'border-primary bg-primary/15 text-primary' : 'border-border hover:border-primary/50')}>
                {opt.label}
              </button>
            ))}
          </div>
        ) : (
          <Textarea className="mt-6 min-h-40 text-base" placeholder="Escreva com suas palavras…"
            value={(value as string) ?? ''} onChange={(e) => answer(e.target.value)} aria-label={q.texto} />
        )}
      </section>

      <div className="mt-6 flex justify-between gap-3">
        <Button variant="outline" size="lg" onClick={() => go(i - 1)} disabled={i === 0}><ArrowLeft className="mr-1 h-4 w-4" /> Voltar</Button>
        <Button size="lg" onClick={next} disabled={q.type === 'scale' && value === undefined}
          className="psi-gradient-bg font-bold text-primary-foreground hover:opacity-90">
          {last ? <>Ver meu mapa <Check className="ml-1 h-4 w-4" /></> : <>{q.type === 'open' && !value ? 'Pular' : 'Próxima'} <ArrowRight className="ml-1 h-4 w-4" /></>}
        </Button>
      </div>
    </div>
  );
}
