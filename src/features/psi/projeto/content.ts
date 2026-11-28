/** Campos do cadastro do projeto: o que preencher, por que, e exemplos ruim/bom. */
export interface FieldGuide { id: string; label: string; oque: string; porque: string; ruim?: string; bom: string; tipo?: 'texto' | 'curto' | 'data' | 'escala' }

export const FIELDS: FieldGuide[] = [
  { id: 'nome', label: 'Nome do projeto', tipo: 'curto', oque: 'Dê um nome curto que você reconheça logo.', porque: 'Um nome claro ajuda você a lembrar do projeto todos os dias.', ruim: 'Projeto 1', bom: 'Faturamento 45 mil' },
  { id: 'objetivo', label: 'Objetivo', oque: 'O que você deseja alcançar?', porque: 'Um objetivo concreto mostra exatamente aonde você quer chegar.', ruim: 'Quero crescer.', bom: 'Quero aumentar meu faturamento mensal de R$ 30.000 para R$ 45.000 em 90 dias.' },
  { id: 'situacao', label: 'Situação atual', oque: 'Como as coisas estão hoje, em números ou fatos?', porque: 'Sem saber o ponto de partida, não dá para medir o avanço.', ruim: 'Está difícil.', bom: 'Faturo R$ 30.000 por mês, com 15 clientes ativos e 2 vendas novas por mês.' },
  { id: 'resultado', label: 'Resultado desejado', oque: 'Como as coisas estarão quando o projeto der certo?', porque: 'Imaginar o resultado ajuda a definir o caminho.', ruim: 'Ganhar mais.', bom: 'Faturar R$ 45.000 por mês, com 22 clientes ativos.' },
  { id: 'prazo', label: 'Prazo', tipo: 'data', oque: 'Até quando você quer chegar lá?', porque: 'Um prazo transforma vontade em compromisso.', ruim: 'Um dia.', bom: '30 de março.' },
  { id: 'importancia', label: 'Importância', tipo: 'escala', oque: 'De 1 a 5, o quanto este projeto importa para você agora?', porque: 'Ajuda a decidir onde colocar sua energia.', bom: '5 — é o projeto que mais muda minha vida hoje.' },
  { id: 'motivo', label: 'Motivo', oque: 'Por que isso é importante para você?', porque: 'Nos dias difíceis, o motivo é o que faz você continuar.', ruim: 'Porque sim.', bom: 'Quero dar mais segurança para minha família e contratar uma pessoa para me ajudar.' },
  { id: 'recursos', label: 'Recursos', oque: 'O que você já tem que ajuda: conhecimento, contatos, dinheiro, tempo, ferramentas?', porque: 'Você provavelmente tem mais recursos do que imagina.', ruim: 'Nada.', bom: 'Carteira de 15 clientes, 2 horas livres por dia, um site e um bom produto.' },
  { id: 'dificuldades', label: 'Dificuldades', oque: 'O que pode atrapalhar?', porque: 'Prever obstáculos ajuda a se preparar para eles.', ruim: 'Tudo.', bom: 'Tenho receio de abordar clientes novos e pouco tempo por causa da operação.' },
  { id: 'tentou', label: 'O que já tentou', oque: 'O que você já fez para chegar lá e o que aconteceu?', porque: 'Aprender com tentativas anteriores evita repetir o que não funcionou.', ruim: 'Já tentei de tudo.', bom: 'Fiz anúncios por 1 mês, gastei R$ 2.000 e consegui só 1 cliente.' },
  { id: 'criterio', label: 'Como saberá que alcançou', oque: 'Qual sinal concreto vai mostrar que deu certo?', porque: 'Um sinal claro evita a sensação de "nunca está bom".', ruim: 'Quando eu me sentir bem.', bom: 'Quando o extrato mostrar R$ 45.000 de faturamento em um mês.' },
];

export const WIZARD_STEPS = [
  { titulo: 'Sua ideia', campos: ['nome', 'objetivo'] },
  { titulo: 'Ponto de partida e chegada', campos: ['situacao', 'resultado', 'prazo', 'importancia', 'motivo'] },
  { titulo: 'Recursos e desafios', campos: ['recursos', 'dificuldades', 'tentou'] },
  { titulo: 'Como saber que deu certo', campos: ['criterio'] },
];

/** Cenário externo (PEST) em linguagem simples. */
export const PEST = [
  { id: 'economia', label: 'Dinheiro e mercado', pergunta: 'O que está acontecendo com a economia ou o seu mercado que afeta o projeto?', exemplo: 'Os clientes estão mais cautelosos para gastar.' },
  { id: 'pessoas', label: 'Pessoas e comportamento', pergunta: 'O que mudou no comportamento das pessoas ou clientes?', exemplo: 'Mais gente compra pelo WhatsApp.' },
  { id: 'tecnologia', label: 'Tecnologia', pergunta: 'Que ferramenta ou tecnologia pode ajudar ou atrapalhar?', exemplo: 'Um CRM gratuito pode organizar meus contatos.' },
  { id: 'regras', label: 'Regras e leis', pergunta: 'Existe alguma regra, lei ou imposto que influencia o projeto?', exemplo: 'Mudança no MEI pode alterar meu limite de faturamento.' },
] as const;

/** Etapas do ciclo PDCA traduzidas. */
export const PHASES = [
  { id: 'planejar', label: 'Planejar', dica: 'Organizar o que será feito.' },
  { id: 'executar', label: 'Executar', dica: 'Colocar as ações em prática.' },
  { id: 'verificar', label: 'Verificar', dica: 'Medir se está dando resultado.' },
  { id: 'ajustar', label: 'Ajustar', dica: 'Corrigir o rumo e repetir o que funciona.' },
] as const;
export type PhaseId = typeof PHASES[number]['id'];
