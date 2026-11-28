import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ClipboardList, NotebookPen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { PsiProgress } from '@/features/psi/components/PsiProgress';
import { QUESTIONS } from '@/features/psi/mapa/content';
import { computeMap } from '@/features/psi/mapa/engine';
import { MapOverview } from '@/features/psi/mapa/MapOverview';
import { MyStory } from '@/features/psi/mapa/MyStory';
import { Questionnaire } from '@/features/psi/mapa/Questionnaire';
import { usePsiMap } from '@/features/psi/mapa/usePsiMap';
import { cn } from '@/lib/utils';

type View = 'mapa' | 'questionario' | 'historia';

export default function MeuMapa() {
  const [params, setParams] = useSearchParams();
  const view = (params.get('v') as View) || 'mapa';
  const setView = (v: View) => setParams((p) => { p.set('v', v); return p; });
  const { state, update, loading, status, signedIn } = usePsiMap();
  const result = useMemo(() => computeMap(state.answers), [state.answers]);

  if (!signedIn) {
    return (
      <div className="psi-card mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-bold">Entre para montar seu mapa</h1>
        <p className="mt-2 text-muted-foreground">Suas respostas ficam salvas na sua conta para você continuar quando quiser.</p>
        <Button asChild size="lg" className="psi-gradient-bg mt-6 font-bold text-primary-foreground"><Link to="/auth">Entrar</Link></Button>
      </div>
    );
  }
  if (loading) return <p className="text-muted-foreground">Carregando seu mapa…</p>;

  if (view === 'questionario') {
    return <Questionnaire state={state} update={update} status={status} onFinish={() => setView('mapa')} onExit={() => setView('mapa')} />;
  }

  const started = result.answered > 0;
  const done = !!state.completed_at;

  return (
    <>
      <PsiPageHeader eyebrow="Autoconhecimento" title="Meu Mapa" description="Entenda seus recursos, forças e bloqueios para saber por onde crescer." />

      <div className="mb-8 flex gap-2 rounded-xl bg-muted p-1" role="tablist">
        {([['mapa', 'Meu mapa'], ['historia', 'Minha história']] as const).map(([v, l]) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
            className={cn('flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors', view === v ? 'bg-background text-foreground' : 'text-muted-foreground')}>{l}</button>
        ))}
      </div>

      {view === 'historia' ? <MyStory state={state} update={update} status={status} /> : (
        <div className="space-y-6">
          {!done && (
            <section className="psi-card">
              <ClipboardList className="mb-3 h-7 w-7 text-primary" />
              <h2 className="text-2xl font-bold">{started ? 'Continue seu diagnóstico' : 'Comece pelo diagnóstico'}</h2>
              <p className="mt-2 text-muted-foreground">{QUESTIONS.length} perguntas sobre situações do dia a dia, uma por vez. Leva uns 15 minutos e tudo fica salvo — você pode parar e voltar quando quiser.</p>
              {started && <div className="mt-5"><PsiProgress value={Math.round((result.answered / result.total) * 100)} label={`${result.answered} de ${result.total} respondidas`} /></div>}
              <Button size="lg" onClick={() => setView('questionario')} className="psi-gradient-bg mt-6 h-12 font-bold text-primary-foreground hover:opacity-90">
                {started ? 'CONTINUAR' : 'COMEÇAR AGORA'} <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </section>
          )}
          {started && <MapOverview result={result} state={state} update={update} />}
          {done && (
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => { update((s) => ({ ...s, current_index: 0 })); setView('questionario'); }}>Revisar minhas respostas</Button>
              <Button variant="outline" onClick={() => setView('historia')}><NotebookPen className="mr-1 h-4 w-4" />Escrever minha história</Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
