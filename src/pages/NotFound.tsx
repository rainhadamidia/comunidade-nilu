import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-center text-foreground">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Página não encontrada</p>
        <h1 className="mt-3 text-4xl font-extrabold">Este caminho não existe</h1>
        <Button asChild className="psi-gradient-bg mt-8 font-bold text-primary-foreground"><Link to="/psi">Voltar ao painel</Link></Button>
      </div>
    </main>
  );
}
