import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import type { Help } from './content';

/** Explicação, exemplo e orientação — presente em todo campo do Meu Mapa. */
export function HelpBox({ help }: { help: Help }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4">
      <button type="button" onClick={() => setOpen(!open)} className="inline-flex items-center gap-2 text-sm font-semibold text-primary" aria-expanded={open}>
        <HelpCircle className="h-4 w-4" /> {open ? 'Esconder ajuda' : 'Não sei como responder'}
      </button>
      {open && (
        <div className="mt-3 space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm animate-fade-in">
          <p><span className="font-semibold">O que é: </span><span className="text-muted-foreground">{help.explicacao}</span></p>
          <p><span className="font-semibold">Exemplo: </span><span className="text-muted-foreground">{help.exemplo}</span></p>
          <p><span className="font-semibold">Como responder: </span><span className="text-muted-foreground">{help.orientacao}</span></p>
        </div>
      )}
    </div>
  );
}
