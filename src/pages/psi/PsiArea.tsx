import { Navigate, useParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { PsiProgress } from '@/features/psi/components/PsiProgress';
import { findPsiArea } from '@/features/psi/config/navigation';

/** Fundação: cada área mostra seu propósito. O módulo funcional entra na fase indicada, após autorização. */
export default function PsiArea() {
  const { area } = useParams();
  const current = findPsiArea(area);
  if (!current) return <Navigate to="/psi/mapa" replace />;

  return (
    <>
      <PsiPageHeader eyebrow="Projeto de Sucesso Integrado" title={current.label} description={current.purpose} />
      <div className="grid gap-5 md:grid-cols-2">
        <section className="psi-card">
          <current.icon className="mb-4 h-8 w-8 text-primary" />
          <h2 className="text-xl font-bold">Por que isso importa</h2>
          <p className="mt-2 text-base text-muted-foreground">{current.why}</p>
        </section>
        <section className="psi-card flex flex-col justify-between">
          <div>
            <Sparkles className="mb-4 h-8 w-8 text-psi-orange" />
            <h2 className="text-xl font-bold">Em preparação</h2>
            <p className="mt-2 text-base text-muted-foreground">Esta área está sendo construída com cuidado e chega em breve.</p>
          </div>
          <div className="mt-6"><PsiProgress value={0} label="Sua jornada" /></div>
        </section>
      </div>
    </>
  );
}
