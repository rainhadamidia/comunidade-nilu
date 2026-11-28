import { Link } from 'react-router-dom';
export function PsiLogo() {
  return (
    <Link to="/psi" aria-label="Início do PSI" className="flex items-center gap-3">
      <div className="psi-gradient-bg grid h-10 w-10 place-items-center rounded-xl text-lg font-extrabold text-primary-foreground">P</div>
      <div className="leading-tight">
        <p className="text-lg font-extrabold tracking-tight">PSI</p>
        <p className="text-xs text-muted-foreground">Projeto de Sucesso Integrado</p>
      </div>
    </Link>
  );
}
