import { Mic } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { STORY_PROMPTS } from './content';
import { HelpBox } from './HelpBox';
import { SaveIndicator } from './SaveIndicator';
import type { MapState, SaveStatus } from './usePsiMap';

interface Props { state: MapState; update: (fn: (s: MapState) => MapState) => void; status: SaveStatus }

export function MyStory({ state, update, status }: Props) {
  const set = (id: string, v: string) => update((s) => ({ ...s, story: { ...s.story, [id]: v } }));
  return (
    <div className="space-y-5">
      <div className="psi-card">
        <p className="text-lg leading-relaxed">Conte sua história com liberdade. Não precisa escrever de forma organizada. Fale sobre experiências, conquistas, dificuldades, projetos interrompidos, relacionamentos, momentos marcantes, objetivos e aquilo que sente que está impedindo seu crescimento.</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-dashed border-border px-4 py-2 text-sm text-muted-foreground" title="Em breve">
            <Mic className="h-4 w-4" /> Gravar em áudio — em breve
          </span>
          <SaveIndicator status={status} />
        </div>
      </div>
      {STORY_PROMPTS.map((p) => (
        <section key={p.id} className="psi-card">
          <label htmlFor={`story-${p.id}`} className="block">
            <span className="text-sm font-semibold uppercase tracking-widest text-primary">{p.titulo}</span>
            <span className="mt-1 block text-xl font-bold">{p.pergunta}</span>
          </label>
          <HelpBox help={{ explicacao: 'Use estas perguntas só como ponto de partida. Escreva o quanto quiser.', exemplo: p.exemplo, orientacao: 'Escreva como se estivesse contando para um amigo. Você pode voltar e editar quando quiser.' }} />
          <Textarea id={`story-${p.id}`} className="mt-4 min-h-32 text-base" placeholder="Escreva aqui…"
            value={state.story[p.id] ?? ''} onChange={(e) => set(p.id, e.target.value)} />
        </section>
      ))}
    </div>
  );
}
