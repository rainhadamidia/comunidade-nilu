import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { ProjectWizard } from '@/features/psi/projeto/ProjectWizard';
import { ProjectView } from '@/features/psi/projeto/ProjectView';
import { useProject, useProjects } from '@/features/psi/projeto/api';

export default function MeuProjetoPsi() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const id = params.get('id') ?? undefined;
  const novo = params.get('novo') === '1';
  const projects = useProjects(user?.id);
  const project = useProject(id);

  if (!user) {
    return (
      <div className="psi-card mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-bold">Entre para criar seu projeto</h1>
        <p className="mt-2 text-muted-foreground">Seu projeto fica salvo na sua conta.</p>
        <Button asChild size="lg" className="psi-gradient-bg mt-6 font-bold text-primary-foreground"><Link to="/auth">Entrar</Link></Button>
      </div>
    );
  }

  if (novo) return <ProjectWizard userId={user.id} onCancel={() => setParams({})} onCreated={(pid) => { projects.refetch(); setParams({ id: pid }); }} />;

  if (id) {
    if (project.isLoading) return <p className="text-muted-foreground">Carregando projeto…</p>;
    if (project.isError || !project.data) return <div className="psi-card"><p>Projeto não encontrado.</p><Button variant="outline" className="mt-4" onClick={() => setParams({})}>Ver meus projetos</Button></div>;
    return <ProjectView project={project.data} userId={user.id} onBack={() => setParams({})} />;
  }

  const list = projects.data ?? [];
  return (
    <>
      <PsiPageHeader eyebrow="Projeto de Sucesso Integrado" title="Meu Projeto" description="Transforme uma ideia em um plano claro, com etapas, prazos e próximos passos."
        action={list.length > 0 && <Button onClick={() => setParams({ novo: '1' })} className="psi-gradient-bg font-bold text-primary-foreground"><Plus className="mr-1 h-4 w-4" />Novo projeto</Button>} />
      {projects.isLoading ? <p className="text-muted-foreground">Carregando…</p> : projects.isError ? <p className="text-destructive">Não foi possível carregar seus projetos.</p> : list.length === 0 ? (
        <section className="psi-card text-center">
          <h2 className="text-2xl font-bold">Qual objetivo você quer realizar?</h2>
          <p className="mx-auto mt-2 max-w-lg text-muted-foreground">Em 4 passos simples, com exemplos em cada campo, você monta um projeto claro e mensurável. Não precisa saber nenhuma metodologia.</p>
          <Button size="lg" onClick={() => setParams({ novo: '1' })} className="psi-gradient-bg mt-6 h-12 font-bold text-primary-foreground">CRIAR MEU PROJETO <ArrowRight className="ml-1 h-4 w-4" /></Button>
        </section>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((p) => (
            <li key={p.id}>
              <button onClick={() => setParams({ id: p.id })} className="psi-card psi-card-interactive w-full text-left">
                <p className="text-xl font-bold">{p.nome}</p>
                <p className="mt-1 line-clamp-2 text-muted-foreground">{p.objetivo}</p>
                {p.deadline && <p className="mt-3 text-sm text-primary">Prazo: {new Date(p.deadline + 'T12:00:00').toLocaleDateString('pt-BR')}</p>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
