import { DIMENSIONS, type BlockId, type CompetencyId } from '../mapa/content';
import { dimensionScores, type Answers } from '../mapa/engine';
import { PHASES, type PhaseId } from './content';

export type Details = Record<string, string>;
export interface Milestone { id: string; titulo: string; data: string; fase: PhaseId; feito: boolean }
export interface Indicator { id: string; nome: string; atual: number; meta: number }
export interface Planning { pest?: Record<string, string>; marcos?: Milestone[]; indicadores?: Indicator[]; resultados?: string; aprendizados?: { data: string; texto: string }[] }

const hasNumber = (s = '') => /\d/.test(s);
const words = (s = '') => s.trim().split(/\s+/).filter(Boolean).length;

/** SMART traduzido: o objetivo está claro? */
export function smartCheck(d: Details) {
  return [
    { id: 'especifico', label: 'Diz exatamente o que você quer', ok: words(d.objetivo) >= 6 },
    { id: 'mensuravel', label: 'Tem um número para medir', ok: hasNumber(d.objetivo) || hasNumber(d.resultado) },
    { id: 'alcancavel', label: 'Você sabe com o que pode contar', ok: words(d.recursos) >= 3 },
    { id: 'relevante', label: 'Tem um motivo forte', ok: words(d.motivo) >= 3 },
    { id: 'prazo', label: 'Tem prazo definido', ok: !!d.prazo },
  ];
}

const KEYWORDS: [RegExp, CompetencyId[]][] = [
  [/vend|client|faturament|receita|comerci/i, ['comunicacao', 'execucao', 'negociacao', 'consistencia', 'vendas']],
  [/equipe|contrat|time|lider|funcion/i, ['lideranca', 'delegacao', 'comunicacao']],
  [/organiz|processo|rotina|tempo/i, ['organizacao', 'planejamento', 'consistencia']],
  [/lan[cç]a|abrir|criar|novo|produto|neg[oó]cio/i, ['estrategia', 'execucao', 'decisao', 'planejamento']],
  [/pre[cç]o|cobr|valor|margem|lucro/i, ['negociacao', 'analise', 'vendas']],
  [/estud|curso|aprend|livro|h[aá]bito|sa[uú]de/i, ['consistencia', 'organizacao', 'execucao']],
];

const BLOCKS_BY_COMP: Partial<Record<CompetencyId, BlockId[]>> = {
  vendas: ['exposicao', 'cobrar_valor'], negociacao: ['cobrar_valor'], execucao: ['procrastinacao', 'comecar_terminar'],
  consistencia: ['procrastinacao'], comunicacao: ['exposicao'], decisao: ['medo_errar'], delegacao: ['autocobranca'],
  estrategia: ['medo_errar'], lideranca: ['relacoes'],
};

/** Competências do projeto + pontos de atenção cruzando com o Meu Mapa. */
export function relatedToMap(d: Details, mapAnswers: Answers | null) {
  const text = `${d.nome ?? ''} ${d.objetivo ?? ''} ${d.resultado ?? ''}`;
  const comps: CompetencyId[] = [];
  for (const [re, list] of KEYWORDS) if (re.test(text)) for (const c of list) if (!comps.includes(c)) comps.push(c);
  if (!comps.length) comps.push('planejamento', 'execucao', 'consistencia');
  const competencias = comps.slice(0, 5);

  const scores = mapAnswers ? dimensionScores(mapAnswers) : {};
  const blockIds = [...new Set(competencias.flatMap((c) => BLOCKS_BY_COMP[c] ?? []))];
  const atencao = blockIds
    .filter((b) => !mapAnswers || (scores[b] ?? 0) >= 50)
    .sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))
    .map((b) => DIMENSIONS[b].label);
  return {
    competencias: competencias.map((c) => ({ id: c, label: DIMENSIONS[c].label, score: scores[c] as number | undefined })),
    atencao,
    fromMap: !!mapAnswers,
  };
}

/** GUT de uma ação → prioridade. */
export function gutPriority(g: number, u: number, t: number): { score: number; prioridade: 'alta' | 'media' | 'baixa' } {
  const score = g * u * t;
  return { score, prioridade: score >= 60 ? 'alta' : score >= 20 ? 'media' : 'baixa' };
}

const PRIORITY_RANK = { alta: 0, media: 1, baixa: 2 } as const;
export interface ActionLike { id: string; nome: string; prazo: string | null; prioridade: 'alta' | 'media' | 'baixa'; gut_score: number | null; feita: boolean }

/** Ordem do plano: pendentes primeiro, depois prioridade, GUT e prazo. */
export function sortActions<T extends ActionLike>(list: T[]): T[] {
  return [...list].sort((a, b) =>
    Number(a.feita) - Number(b.feita) ||
    PRIORITY_RANK[a.prioridade] - PRIORITY_RANK[b.prioridade] ||
    (b.gut_score ?? 0) - (a.gut_score ?? 0) ||
    (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999'));
}

export function nextAction<T extends ActionLike>(list: T[]) { return sortActions(list).find((a) => !a.feita); }

/** Progresso: metade pelas ações concluídas, metade pelos marcos. Sem marcos, só ações. */
export function projectProgress(actions: ActionLike[], marcos: Milestone[] = []) {
  const a = actions.length ? actions.filter((x) => x.feita).length / actions.length : null;
  const m = marcos.length ? marcos.filter((x) => x.feito).length / marcos.length : null;
  const parts = [a, m].filter((x): x is number => x !== null);
  return parts.length ? Math.round((parts.reduce((s, x) => s + x, 0) / parts.length) * 100) : 0;
}

/** Marcos iniciais distribuídos nas 4 etapas até o prazo. */
export function defaultMilestones(start: Date, deadline: string): Milestone[] {
  const end = new Date(deadline + 'T12:00:00');
  const span = Math.max(end.getTime() - start.getTime(), 4 * 86400000);
  const titles = ['Plano pronto e primeiras ações definidas', 'Metade do caminho executada', 'Resultados medidos', 'Objetivo alcançado'];
  return PHASES.map((p, i) => ({
    id: p.id, fase: p.id, feito: false, titulo: titles[i],
    data: new Date(start.getTime() + (span * (i + 1)) / 4).toISOString().slice(0, 10),
  }));
}
