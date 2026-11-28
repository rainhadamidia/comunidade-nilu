export const FREQ = { diaria: 'Todo dia', semanal: 'Toda semana', mensal: 'Todo mês' } as const;
export type Freq = keyof typeof FREQ;

export const GUIA = [
  { t: 'O que é um indicador?', d: 'Um número que mostra se você está avançando. Ex.: quantos contatos fez na semana.' },
  { t: 'Como escolher', d: 'Se seu objetivo é vender mais, você pode acompanhar faturamento, quantidade de contatos, propostas e vendas. Não precisa acompanhar tudo. Escolha os indicadores que realmente mostram seu avanço.' },
  { t: 'Como medir', d: 'Defina de onde vem o número (planilha, agenda, extrato) e de quanto em quanto tempo vai olhar.' },
  { t: 'Como registrar', d: 'Toque em “Registrar resultado” e coloque o valor do período. Só isso.' },
  { t: 'Como interpretar', d: 'A barra mostra quanto do caminho até a meta você já fez. A seta mostra se melhorou desde o último registro.' },
];

export interface Template { nome: string; descricao: string; mede: string; unidade: string; valor_inicial: number; meta: number; frequencia: Freq; exemplo: string }
export const TEMPLATES: Template[] = [
  { nome: 'Faturamento', descricao: 'Quanto entrou de vendas no mês.', mede: 'Receita mensal', unidade: 'R$', valor_inicial: 30000, meta: 45000, frequencia: 'mensal', exemplo: 'Este mês entraram R$ 36.000 → registre 36000.' },
  { nome: 'Contatos comerciais', descricao: 'Pessoas abordadas na semana.', mede: 'Contatos por semana', unidade: 'contatos', valor_inicial: 0, meta: 25, frequencia: 'semanal', exemplo: 'Nesta semana falei com 12 pessoas → registre 12.' },
  { nome: 'Consistência', descricao: 'Dias em que executei minhas ações prioritárias.', mede: 'Dias por semana', unidade: 'dias', valor_inicial: 0, meta: 5, frequencia: 'semanal', exemplo: 'Executei na segunda, terça e quinta → registre 3.' },
  { nome: 'Conteúdo', descricao: 'Vídeos publicados na semana.', mede: 'Vídeos por semana', unidade: 'vídeos', valor_inicial: 0, meta: 3, frequencia: 'semanal', exemplo: 'Publiquei 2 vídeos → registre 2.' },
];

export const TREND_TXT = { subindo: 'Melhorou desde o último registro', estavel: 'Igual ao último registro', caindo: 'Piorou desde o último registro', sem_dados: 'Registre resultados para ver a tendência' };
