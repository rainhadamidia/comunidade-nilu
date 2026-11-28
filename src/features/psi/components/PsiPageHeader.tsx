import { ReactNode } from 'react';

interface Props { eyebrow?: string; title: string; description?: string; action?: ReactNode }

/** Cabeçalho padrão de toda página do PSI: o quê (título) e por quê (descrição). */
export function PsiPageHeader({ eyebrow, title, description, action }: Props) {
  return (
    <header className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>}
        <h1 className="text-3xl md:text-5xl font-extrabold">{title}</h1>
        {description && <p className="mt-4 text-lg text-muted-foreground">{description}</p>}
      </div>
      {action}
    </header>
  );
}
