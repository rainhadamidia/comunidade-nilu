import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { PSI_AREAS } from '../config/navigation';
import { PsiLogo } from './PsiLogo';

/** Estrutura do participante: menu lateral no desktop, barra inferior no celular. */
export function PsiLayout() {
  return (
    <div className="theme-psi min-h-screen bg-background text-foreground md:flex">
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-border px-5 py-8 sticky top-0 h-screen">
        <PsiLogo />
        <nav aria-label="Navegação principal" className="mt-12 flex flex-col gap-1.5">
          {PSI_AREAS.map((a) => (
            <NavLink key={a.slug} to={`/psi/${a.slug}`}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-xl px-4 py-3.5 text-base font-medium transition-colors',
                isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
              <a.icon className="h-5 w-5" />
              {a.label}
            </NavLink>
          ))}
        </nav>
        <p className="mt-auto text-sm text-muted-foreground">Iluminnare · PSI</p>
      </aside>

      <header className="md:hidden flex items-center justify-between px-5 py-4 border-b border-border">
        <PsiLogo />
      </header>

      <main className="flex-1 pb-28 md:pb-0">
        <div className="mx-auto max-w-4xl px-5 py-8 md:px-10 md:py-14 animate-fade-in"><Outlet /></div>
      </main>

      <nav aria-label="Navegação principal" className="md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        {PSI_AREAS.map((a) => (
          <NavLink key={a.slug} to={`/psi/${a.slug}`}
            className={({ isActive }) => cn(
              'flex flex-col items-center gap-1 py-3 text-[11px] font-semibold leading-tight text-center transition-colors',
              isActive ? 'text-primary' : 'text-muted-foreground')}>
            <a.icon className="h-6 w-6" />
            {a.label.replace(/^(Meu|Minha|Minhas) /, '')}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
