import { Link, NavLink, Navigate, Outlet } from 'react-router-dom';
import { LayoutDashboard, LogOut, Users, ArrowLeftRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { PsiLogo } from '../components/PsiLogo';
import { useMyRoles } from './api';

const NAV = [
  { to: '/mentor', label: 'Painel', icon: LayoutDashboard, end: true },
  { to: '/mentor/participantes', label: 'Participantes', icon: Users, end: false },
];

/** Ambiente do mentor: separado do participante e liberado só para quem tem o papel de mentor. */
export function MentorLayout() {
  const { user, isLoading, logout } = useAuth();
  const roles = useMyRoles(user?.id);
  if (isLoading || (user && roles.isLoading)) return <div className="theme-psi min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!roles.data?.isMentor) {
    return (
      <div className="theme-psi grid min-h-screen place-items-center bg-background p-6 text-foreground">
        <div className="psi-card max-w-md text-center">
          <h1 className="text-2xl font-bold">Área exclusiva para mentores</h1>
          <p className="mt-2 text-muted-foreground">Sua conta ainda não tem acesso ao ambiente do mentor.</p>
          <Link to="/psi" className="mt-6 inline-block font-semibold text-primary">Voltar para a minha área</Link>
        </div>
      </div>
    );
  }
  const link = ({ isActive }: { isActive: boolean }) => cn('flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition-colors',
    isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground');
  return (
    <div className="theme-psi min-h-screen bg-background text-foreground md:flex">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border px-5 py-8 sticky top-0 h-screen">
        <PsiLogo />
        <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-primary">Ambiente do mentor</p>
        <nav aria-label="Navegação do mentor" className="mt-10 flex flex-col gap-1.5">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={link}><n.icon className="h-5 w-5" />{n.label}</NavLink>)}
        </nav>
        <div className="mt-auto space-y-4 text-sm">
          <Link to="/psi" className="flex items-center gap-2 text-muted-foreground hover:text-foreground"><ArrowLeftRight className="h-4 w-4" />Área do participante</Link>
          <button type="button" onClick={logout} className="flex items-center gap-2 text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" />Sair</button>
        </div>
      </aside>
      <header className="md:hidden border-b border-border px-5 py-4">
        <div className="flex items-center justify-between"><PsiLogo /><Link to="/psi" className="text-sm text-muted-foreground">Participante</Link></div>
        <nav aria-label="Navegação do mentor" className="mt-3 flex gap-2">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={link}><n.icon className="h-4 w-4" />{n.label}</NavLink>)}
        </nav>
      </header>
      <main className="flex-1"><div className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-12 animate-fade-in"><Outlet /></div></main>
    </div>
  );
}
