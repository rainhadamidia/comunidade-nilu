import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import type { FieldGuide } from './content';

/** O que preencher, por que, e exemplos — em todo campo do Meu Projeto. */
export function FieldHelp({ f }: { f: Pick<FieldGuide, 'oque' | 'porque' | 'ruim' | 'bom'> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1">
      <p className="text-sm text-muted-foreground">{f.oque}</p>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
        <HelpCircle className="h-3.5 w-3.5" /> {open ? 'Esconder exemplo' : 'Ver por que e exemplo'}
      </button>
      {open && (
        <div className="mt-2 space-y-1.5 rounded-xl border border-border bg-muted/40 p-3 text-sm animate-fade-in">
          <p><span className="font-semibold">Por que: </span><span className="text-muted-foreground">{f.porque}</span></p>
          {f.ruim && <p><span className="font-semibold text-psi-orange">Exemplo ruim: </span><span className="text-muted-foreground">{f.ruim}</span></p>}
          <p><span className="font-semibold text-primary">Exemplo bom: </span><span className="text-muted-foreground">{f.bom}</span></p>
        </div>
      )}
    </div>
  );
}
