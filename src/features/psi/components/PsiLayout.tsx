import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { LogOut, Users } from 'lucide-react';
import { useMyRoles } from '../mentor/api';
import { MentorIALauncher } from '../inteligencia/MentorIALauncher';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { PSI_AREAS } from '../config/navigation';
import { PsiLogo } from './PsiLogo';

/** Estrutura do participante: menu lateral no desktop, barra inferior no celular. */
export function PsiLayout() {
  const { user, isLoading, logout } = useAuth();
  const roles = useMyRoles(user?.id);
  if (isLoading) return <div className="theme-psi min-h-screen bg-background flex items-center justify-center"><PsiLogo /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  const sair = user && (
    <button type="button" onClick={logout} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" />Sair</button>
  );
  return (
    <div className="theme-psi min-h-screen bg-background text-foreground md:flex">
      <aside className="hidden md:flex md:w-60 lg:w-72 shrink-0 flex-col border-r border-border px-5 py-8 sticky top-0 h-screen">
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
        <div className="mt-auto space-y-4">{roles.data?.isMentor && <NavLink to="/mentor" className="flex items-center gap-2 text-sm font-semibold text-primary"><Users className="h-4 w-4" />Ambiente do mentor</NavLink>}{sair}<p className="text-sm text-muted-foreground">Iluminnare · PSI</p></div>
      </aside>

      <header className="md:hidden flex items-center justify-between px-5 py-4 border-b border-border">
        <PsiLogo />
        <div className="flex items-center gap-4">{roles.data?.isMentor && <NavLink to="/mentor" className="text-sm font-semibold text-primary">Mentor</NavLink>}{sair}</div>
      </header>

      <main className="min-w-0 flex-1 pb-28 md:pb-0">
        <div className="mx-auto max-w-4xl px-5 py-8 md:px-10 md:py-14 animate-fade-in"><Outlet /></div>
      </main>

      <MentorIALauncher />
      <nav aria-label="Navegação principal" className="md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        {PSI_AREAS.map((a) => (
          <NavLink key={a.slug} to={`/psi/${a.slug}`}
            className={({ isActive }) => cn(
              'flex flex-col items-center gap-1 py-3 text-xs font-semibold leading-tight text-center transition-colors',
              isActive ? 'text-primary' : 'text-muted-foreground')}>
            <a.icon className="h-6 w-6" />
            {a.label.replace(/^(Meu|Minha|Minhas) /, '').replace(' de Bordo', '')}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
