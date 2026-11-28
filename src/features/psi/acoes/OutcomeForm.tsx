import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Task } from './api';
import { EXEMPLO, MOTIVOS, type ActionStatus } from './content';

/** Registro de resultado. Quando não deu certo, pergunta com acolhimento o que aconteceu. */
export function OutcomeForm({ task, mode, onSave, saving }: { task: Task; mode: 'resultado' | 'nao_feita'; onSave: (p: Partial<Task>) => void; saving: boolean }) {
  const [status, setStatus] = useState<ActionStatus>(mode === 'nao_feita' ? 'nao_realizada' : 'concluida');
  const [motivo, setMotivo] = useState(task.motivo_nao ?? '');
  const [resultado, setResultado] = useState(task.resultado ?? '');
  const [comentario, setComentario] = useState(task.comentario ?? '');
  const [evidencia, setEvidencia] = useState(task.evidencia ?? '');
  const notDone = status !== 'concluida';
  const opts: { id: ActionStatus; label: string }[] = mode === 'nao_feita'
    ? [{ id: 'nao_realizada', label: 'Não consegui fazer' }, { id: 'parcial', label: 'Fiz uma parte' }, { id: 'bloqueada', label: 'Estou travado' }]
    : [{ id: 'concluida', label: 'Fiz tudo' }, { id: 'parcial', label: 'Fiz uma parte' }];

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onSave({ status, motivo_nao: notDone ? motivo || null : null, resultado: resultado || null, comentario: comentario || null, evidencia: evidencia || null }); }}>
      {mode === 'nao_feita' && <p className="text-muted-foreground">Tudo bem, acontece com todo mundo. Entender o motivo ajuda a ajustar o próximo passo.</p>}
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => (
          <button key={o.id} type="button" onClick={() => setStatus(o.id)} className={cn('rounded-full border px-4 py-2 text-sm font-semibold', status === o.id ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{o.label}</button>
        ))}
      </div>
      {notDone && (
        <fieldset>
          <legend className="font-semibold">O que aconteceu?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {MOTIVOS.map((m) => (
              <button key={m} type="button" onClick={() => setMotivo(m)} className={cn('rounded-xl border px-3 py-2.5 text-left text-sm', motivo === m ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{m}</button>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor="o-res" className="font-semibold">Qual foi o resultado?</label>
        <p className="text-sm text-muted-foreground">Ex.: meta {EXEMPLO.meta} → resultado {EXEMPLO.resultado}, e ainda {EXEMPLO.adicional}.</p>
        <Input id="o-res" value={resultado} onChange={(e) => setResultado(e.target.value)} className="mt-2 h-11" />
      </div>
      <div>
        <label htmlFor="o-com" className="font-semibold">Quer comentar algo?</label>
        <p className="text-sm text-muted-foreground">Ex.: dificuldade — {EXEMPLO.dificuldade.toLowerCase()}</p>
        <Textarea id="o-com" value={comentario} onChange={(e) => setComentario(e.target.value)} className="mt-2" />
      </div>
      <div>
        <label htmlFor="o-ev" className="font-semibold">Evidência (opcional)</label>
        <p className="text-sm text-muted-foreground">Um link, print ou descrição que mostre o que foi feito.</p>
        <Input id="o-ev" value={evidencia} onChange={(e) => setEvidencia(e.target.value)} className="mt-2 h-11" />
      </div>
      <Button type="submit" disabled={saving || (notDone && status !== 'parcial' && !motivo)} className="psi-gradient-bg w-full font-bold text-primary-foreground">{saving ? 'Salvando…' : 'Salvar'}</Button>
    </form>
  );
}
