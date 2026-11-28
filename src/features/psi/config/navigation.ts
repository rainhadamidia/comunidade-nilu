import { Compass, Target, ListChecks, NotebookPen, TrendingUp, type LucideIcon } from 'lucide-react';

export interface PsiArea {
  slug: string;
  label: string;
  icon: LucideIcon;
  /** O que é esta área, em linguagem simples */
  purpose: string;
  /** Por que importa para o participante */
  why: string;
  /** Fase do plano em que a área será construída */
  phase: number;
}

/** Fonte única da navegação do participante — usada no menu lateral, na barra inferior e nas páginas. */
export const PSI_AREAS: PsiArea[] = [
  { slug: 'mapa', label: 'Meu Mapa', icon: Compass, phase: 2,
    purpose: 'Seu ponto de partida: como você funciona e onde quer chegar.',
    why: 'Conhecer seu jeito de agir ajuda a escolher caminhos que combinam com você.' },
  { slug: 'projeto', label: 'Meu Projeto', icon: Target, phase: 3,
    purpose: 'O objetivo que você vai realizar, dividido em metas claras.',
    why: 'Um objetivo bem definido transforma vontade em direção.' },
  { slug: 'acoes', label: 'Minhas Ações', icon: ListChecks, phase: 4,
    purpose: 'Os pequenos passos de cada semana para avançar no projeto.',
    why: 'Progresso real vem de ações simples feitas com constância.' },
  { slug: 'diario', label: 'Diário de Bordo', icon: NotebookPen, phase: 5,
    purpose: 'Um espaço para registrar o que aprendeu, sentiu e percebeu.',
    why: 'Refletir sobre o caminho fortalece o que funciona e corrige o que não funciona.' },
  { slug: 'evolucao', label: 'Minha Evolução', icon: TrendingUp, phase: 6,
    purpose: 'Sua jornada em números e conquistas, do início até hoje.',
    why: 'Ver o quanto você já andou dá força para continuar.' },
];

export const findPsiArea = (slug?: string) => PSI_AREAS.find((a) => a.slug === slug);
