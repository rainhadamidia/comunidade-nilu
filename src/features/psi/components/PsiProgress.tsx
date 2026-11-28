/** Barra de progresso com o gradiente da marca. */
export function PsiProgress({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div>
      {label && <div className="mb-2 flex justify-between text-sm"><span className="text-muted-foreground">{label}</span><span className="font-semibold">{v}%</span></div>}
      <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className="psi-gradient-bg h-full rounded-full transition-all duration-700" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}
