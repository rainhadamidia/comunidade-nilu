import { Check, Loader2, AlertCircle } from 'lucide-react';
import type { SaveStatus } from './usePsiMap';

export function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === 'idle') return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
      {status === 'saving' && <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando…</>}
      {status === 'saved' && <><Check className="h-3.5 w-3.5 text-primary" /> Salvo</>}
      {status === 'error' && <><AlertCircle className="h-3.5 w-3.5 text-destructive" /> Não foi possível salvar. Tente de novo.</>}
    </span>
  );
}
