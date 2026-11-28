/** Dados demonstrativos da Etapa 1 — serão substituídos pelos dados reais nas próximas fases. */
export const psiDemo = {
  participante: { nome: 'Rafael' },
  projeto: {
    nome: 'Aumentar faturamento da empresa',
    meta: 'Aumentar faturamento de R$ 30.000 para R$ 45.000 em 90 dias',
    progresso: 35,
    diaAtual: 32,
    prazoDias: 90,
  },
  proximaAcao: { titulo: 'Fazer 5 contatos comerciais', porque: 'Cada contato aproxima você da meta de faturamento.', tempo: '45 min' },
  tarefasHoje: [
    { titulo: 'Fazer 5 contatos comerciais', feita: false },
    { titulo: 'Revisar proposta para o cliente Alfa', feita: true },
    { titulo: 'Anotar os aprendizados do dia', feita: false },
  ],
  indicadores: [
    { label: 'Contatos realizados esta semana', atual: 12, meta: 25 },
    { label: 'Propostas enviadas', atual: 3, meta: 6 },
    { label: 'Dias seguidos ativo', atual: 6, meta: 7 },
  ],
  ultimoDiario: { data: 'Ontem', texto: 'Percebi que rendo mais quando faço os contatos logo pela manhã, antes de abrir o e-mail.' },
  conquistas: [
    { emoji: '🔥', titulo: '6 dias seguidos' },
    { emoji: '🎯', titulo: 'Primeira meta semanal batida' },
    { emoji: '📈', titulo: '1/3 do projeto concluído' },
  ],
  evolucao: [12, 18, 22, 27, 31, 35], // progresso % nas últimas semanas
  mentor: { nome: 'Ana Souza', quando: 'Quinta-feira, 19h' } as { nome: string; quando: string } | null,
};
