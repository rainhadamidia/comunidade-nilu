export type ActionStatus = 'nao_iniciada' | 'em_andamento' | 'concluida' | 'parcial' | 'nao_realizada' | 'bloqueada';

export const STATUS: Record<ActionStatus, { label: string; tone: string }> = {
  nao_iniciada: { label: 'Não iniciada', tone: 'border-border text-muted-foreground' },
  em_andamento: { label: 'Em andamento', tone: 'border-accent text-accent' },
  concluida: { label: 'Concluída', tone: 'border-primary bg-primary/15 text-primary' },
  parcial: { label: 'Parcialmente concluída', tone: 'border-primary/60 text-primary' },
  nao_realizada: { label: 'Não realizada', tone: 'border-border text-muted-foreground' },
  bloqueada: { label: 'Bloqueada', tone: 'border-destructive text-destructive' },
};

export const VIEWS = [
  { id: 'hoje', label: 'Hoje' },
  { id: 'proximas', label: 'Próximas' },
  { id: 'atrasadas', label: 'Atrasadas' },
  { id: 'andamento', label: 'Em andamento' },
  { id: 'concluidas', label: 'Concluídas' },
  { id: 'bloqueadas', label: 'Bloqueadas' },
] as const;
export type ViewId = typeof VIEWS[number]['id'];

export const MOTIVOS = [
  'Falta de tempo', 'Falta de clareza', 'Esqueci', 'Surgiu outra prioridade',
  'Dificuldade', 'Bloqueio', 'Não era mais relevante', 'Outro motivo',
];

/** Exemplo didático mostrado ao criar e ao registrar resultado. */
export const EXEMPLO = {
  nome: 'Fazer 5 contatos comerciais',
  porque: 'Aumentar as oportunidades de venda.',
  como: 'Entrar em contato com 5 potenciais clientes.',
  meta: '5 contatos',
  resultado: '3 contatos',
  adicional: '1 reunião agendada',
  dificuldade: 'Insegurança na abordagem.',
};

export const PDCA = [
  { id: 'plan', label: 'Planejar', texto: 'Defina o objetivo, as ações, o prazo e a meta.' },
  { id: 'do', label: 'Executar', texto: 'Comece, acompanhe e conclua as ações.' },
  { id: 'check', label: 'Verificar', texto: 'Compare o que planejou com o que aconteceu.' },
  { id: 'act', label: 'Ajustar', texto: 'Reorganize, registre o que aprendeu e corrija a rota.' },
] as const;
export type PdcaId = typeof PDCA[number]['id'];
