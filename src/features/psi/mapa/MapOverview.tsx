import { useState } from 'react';
import { ChevronDown, Compass, Flag, Sparkles, Target, Zap, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DIMENSIONS } from './content';
import type { MapResult } from './engine';
import { Conclusions } from './Conclusions';
import type { MapState } from './usePsiMap';

interface Props { result: MapResult; state: MapState; update: (fn: (s: MapState) => MapState) => void }

function Expand({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="psi-card">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left" aria-expanded={open}>
        <h2 className="text-xl font-bold">{title}</h2>
        <ChevronDown className={cn('h-5 w-5 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-5 animate-fade-in">{children}</div>}
    </section>
  );
}

function Bar({ label, score, inverse = false }: { label: string; score: number; inverse?: boolean }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm"><span>{label}</span><span className="font-semibold text-muted-foreground">{score}</span></div>
      <div className="h-2.5 rounded-full bg-muted">
        <div className={cn('h-full rounded-full', inverse ? 'bg-psi-orange' : 'psi-gradient-bg')} style={{ width: `${Math.max(score, 3)}%` }} />
      </div>
    </div>
  );
}

export function MapOverview({ result, state, update }: Props) {
  const { resumo, swot } = result;
  const cards = [
    { icon: Sparkles, label: 'Principal força', value: resumo.forca?.label },
    { icon: AlertTriangle, label: 'Principal ponto de atenção', value: resumo.atencao?.label },
    { icon: Flag, label: 'Principal prioridade', value: resumo.prioridade?.label },
    { icon: Target, label: 'Competência a desenvolver', value: resumo.desenvolver?.label },
  ];
  const recursos = typeof state.answers.q35 === 'string' ? state.answers.q35 : '';
  const crencas = typeof state.answers.q36 === 'string' ? state.answers.q36 : '';

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <div key={c.label} className="psi-card">
            <c.icon className="mb-3 h-6 w-6 text-primary" />
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-2xl font-bold">{c.value ?? 'Responda mais perguntas'}</p>
          </div>
        ))}
      </div>
      {resumo.proximaAcao && (
        <section className="psi-card border-primary/40">
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary"><Zap className="h-4 w-4" /> Próxima ação sugerida</p>
          <p className="mt-3 text-xl font-bold">{resumo.proximaAcao}</p>
        </section>
      )}
      <p className="text-sm text-muted-foreground">Estas leituras são hipóteses para reflexão, não verdades sobre você. Confirme, discorde ou acrescente o seu olhar logo abaixo.</p>

      <Expand title="O que o mapa sugere sobre você" defaultOpen>
        <Conclusions hipoteses={result.hipoteses} state={state} update={update} />
      </Expand>

      <Expand title="Minhas competências">
        <div className="grid gap-4 md:grid-cols-2">
          {result.competencias.map((c) => <Bar key={c.id} label={c.label} score={c.score} />)}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">De 0 a 100, com base nas suas respostas.</p>
      </Expand>

      <Expand title="Mapa SWOT">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { t: 'Forças', d: 'O que já funciona bem em você', items: swot.forcas },
            { t: 'Pontos de melhoria', d: 'O que pode crescer', items: swot.fraquezas },
            { t: 'Oportunidades', d: 'Portas que você pode abrir', items: swot.oportunidades },
            { t: 'Bloqueios', d: 'O que pode travar seu caminho', items: swot.ameacas },
          ].map((q) => (
            <div key={q.t} className="rounded-xl border border-border p-4">
              <p className="font-bold">{q.t}</p>
              <p className="text-xs text-muted-foreground">{q.d}</p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {q.items.length ? q.items.map((x) => <li key={x}>• {x}</li>) : <li className="text-muted-foreground">Nada em destaque por enquanto.</li>}
              </ul>
            </div>
          ))}
        </div>
      </Expand>

      <Expand title="Prioridades de desenvolvimento (GUT)">
        <p className="mb-4 text-sm text-muted-foreground">Gravidade × Urgência × Tendência, de 1 a 5 cada. Quanto maior o total, mais vale começar por ali.</p>
        <ol className="space-y-3">
          {result.gut.slice(0, 5).map((g, idx) => (
            <li key={g.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-4">
              <div>
                <p className="font-semibold">{idx + 1}. {g.label}</p>
                <p className="text-xs text-muted-foreground">G {g.g} · U {g.u} · T {g.t}</p>
              </div>
              <span className="text-2xl font-extrabold psi-gradient-text">{g.total}</span>
            </li>
          ))}
          {!result.gut.length && <li className="text-muted-foreground">Nenhuma prioridade crítica apareceu.</li>}
        </ol>
      </Expand>

      <Expand title="Bloqueios, crenças e pontos cegos">
        <div className="space-y-5">
          <div className="space-y-3">{result.bloqueios.map((b) => <Bar key={b.id} label={DIMENSIONS[b.id].label} score={b.score} inverse />)}</div>
          {crencas && <p><span className="font-semibold">A frase que você se diz: </span><span className="italic text-muted-foreground">“{crencas}”</span></p>}
          {result.pontosCegos.map((p) => <p key={p} className="flex gap-2 text-sm"><Compass className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{p}</p>)}
        </div>
      </Expand>

      {recursos && (
        <Expand title="Meus recursos"><p className="whitespace-pre-line text-muted-foreground">{recursos}</p></Expand>
      )}
    </div>
  );
}
