export interface JournalQuestion { id: string; texto: string; exemplo: string; rapido: boolean; opcional: boolean }

/** Perguntas do registro. As do registro rápido têm `rapido: true`. */
export const QUESTIONS: JournalQuestion[] = [
  { id: 'aconteceu', texto: 'O que aconteceu hoje?', exemplo: 'Dia corrido, com duas reuniões e um cliente novo.', rapido: true, opcional: false },
  { id: 'fiz', texto: 'O que eu fiz?', exemplo: 'Liguei para 3 clientes e mandei 2 propostas.', rapido: true, opcional: true },
  { id: 'nao_fiz', texto: 'O que eu não fiz?', exemplo: 'Não revisei a planilha de custos.', rapido: false, opcional: true },
  { id: 'ajudou', texto: 'O que me ajudou a avançar?', exemplo: 'Ter um prazo claro para a proposta.', rapido: false, opcional: true },
  { id: 'atrapalhou', texto: 'O que me atrapalhou?', exemplo: 'Muitas mensagens no celular.', rapido: true, opcional: true },
  { id: 'diferente', texto: 'O que eu poderia ter feito diferente?', exemplo: 'Deixar o celular longe na primeira hora.', rapido: false, opcional: true },
  { id: 'aprendi', texto: 'O que aprendi?', exemplo: 'Quando sei exatamente o que fazer, faço mais rápido.', rapido: false, opcional: true },
  { id: 'proximo', texto: 'Qual será meu próximo passo?', exemplo: 'Amanhã cedo, revisar a planilha de custos.', rapido: true, opcional: true },
];

export const BEHAVIORS = [
  'Executor', 'Comunicador', 'Líder', 'Analítico', 'Planejador', 'Criativo', 'Organizador',
  'Negociador', 'Observador', 'Perfeccionista', 'Procrastinador', 'Evitador', 'Centralizador', 'Disperso',
];

export const WELCOME = 'Não existe dia perfeito. O importante é perceber o que aconteceu e aprender com ele.';
