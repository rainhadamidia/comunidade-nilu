import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { PsiProgress } from '../components/PsiProgress';
import { FIELDS, WIZARD_STEPS } from './content';
import { defaultMilestones, smartCheck, type Details } from './engine';
import { FieldHelp } from './FieldHelp';

const DRAFT_KEY = 'psi-project-draft';

export function ProjectWizard({ userId, onCreated, onCancel }: { userId: string; onCreated: (id: string) => void; onCancel: () => void }) {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Details>(() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}'); } catch { return {}; } });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (id: string, v: string) => setD((p) => { const n = { ...p, [id]: v }; localStorage.setItem(DRAFT_KEY, JSON.stringify(n)); return n; });
  const s = WIZARD_STEPS[step];
  const last = step === WIZARD_STEPS.length - 1;
  const required = ['nome', 'objetivo', 'prazo'];
  const canNext = s.campos.filter((c) => required.includes(c)).every((c) => (d[c] ?? '').trim());

  const create = async () => {
    setSaving(true); setError('');
    const today = new Date();
    const prazoDias = Math.max(1, Math.round((new Date(d.prazo + 'T12:00:00').getTime() - today.getTime()) / 86400000));
    const { data, error } = await supabase.from('psi_projects').insert({
      user_id: userId, nome: d.nome.trim(), objetivo: d.objetivo.trim(), descricao: d.resultado ?? null,
      prazo_dias: prazoDias, deadline: d.prazo, details: d as never,
      prioridade: Number(d.importancia) >= 4 ? 'alta' : Number(d.importancia) <= 2 ? 'baixa' : 'media',
      planning: { marcos: defaultMilestones(today, d.prazo), indicadores: [], pest: {} } as never,
    }).select('id').single();
    setSaving(false);
    if (error || !data) { setError('Não foi possível criar o projeto. Tente de novo.'); return; }
    localStorage.removeItem(DRAFT_KEY);
    onCreated(data.id);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Novo projeto</p>
        <button onClick={onCancel} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /> Sair</button>
      </div>
      <PsiProgress value={Math.round(((step + 1) / WIZARD_STEPS.length) * 100)} label={`Passo ${step + 1} de ${WIZARD_STEPS.length}`} />
      <h1 className="mt-6 text-3xl font-extrabold">{s.titulo}</h1>

      <div key={step} className="mt-6 space-y-6 animate-fade-in">
        {s.campos.map((id) => {
          const f = FIELDS.find((x) => x.id === id)!;
          return (
            <div key={id} className="psi-card">
              <label htmlFor={`f-${id}`} className="text-lg font-bold">{f.label}{required.includes(id) && <span className="text-primary"> *</span>}</label>
              <FieldHelp f={f} />
              <div className="mt-3">
                {f.tipo === 'curto' && <Input id={`f-${id}`} value={d[id] ?? ''} onChange={(e) => set(id, e.target.value)} className="h-12 text-base" />}
                {f.tipo === 'data' && <Input id={`f-${id}`} type="date" min={new Date().toISOString().slice(0, 10)} value={d[id] ?? ''} onChange={(e) => set(id, e.target.value)} className="h-12 text-base" />}
                {f.tipo === 'escala' && (
                  <div className="flex gap-2" role="radiogroup" aria-label={f.label}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={d[id] === String(n)} onClick={() => set(id, String(n))}
                        className={cn('h-12 flex-1 rounded-xl border text-lg font-bold', d[id] === String(n) ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{n}</button>
                    ))}
                  </div>
                )}
                {!f.tipo && <Textarea id={`f-${id}`} value={d[id] ?? ''} onChange={(e) => set(id, e.target.value)} className="min-h-24 text-base" />}
              </div>
            </div>
          );
        })}

        {last && (
          <div className="psi-card">
            <h2 className="text-lg font-bold">Seu objetivo está claro?</h2>
            <p className="text-sm text-muted-foreground">Uma checagem rápida para deixar o projeto mais forte. Você pode ajustar depois.</p>
            <ul className="mt-3 space-y-2">
              {smartCheck(d).map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-sm">
                  {c.ok ? <Check className="h-4 w-4 text-primary" /> : <span className="h-4 w-4 rounded-full border border-psi-orange" />}
                  <span className={cn(!c.ok && 'text-muted-foreground')}>{c.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      <div className="mt-6 flex justify-between gap-3">
        <Button variant="outline" size="lg" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft className="mr-1 h-4 w-4" />Voltar</Button>
        <Button size="lg" disabled={!canNext || saving} onClick={() => (last ? create() : setStep(step + 1))} className="psi-gradient-bg font-bold text-primary-foreground hover:opacity-90">
          {last ? (saving ? 'Criando…' : 'Criar meu projeto') : 'Continuar'} {!last && <ArrowRight className="ml-1 h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}
