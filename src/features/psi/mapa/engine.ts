import { DIMENSIONS, QUESTIONS, type BlockId, type CompetencyId, type DimensionId } from './content';

export type Answers = Record<string, number | string>;

export interface ScoredDim { id: DimensionId; label: string; score: number }
export interface GutItem { id: DimensionId; label: string; g: number; u: number; t: number; total: number; acao: string }
export interface Hypothesis { id: string; titulo: string; texto: string }

export interface MapResult {
  answered: number;
  total: number;
  competencias: ScoredDim[];
  bloqueios: ScoredDim[];
  swot: { forcas: string[]; fraquezas: string[]; oportunidades: string[]; ameacas: string[] };
  gut: GutItem[];
  pontosCegos: string[];
  resumo: { forca?: ScoredDim; atencao?: ScoredDim; prioridade?: GutItem; desenvolver?: ScoredDim; proximaAcao?: string };
  hipoteses: Hypothesis[];
}

/** Pares onde uma competência alta convive com um bloqueio alto — possível ponto cego. */
const BLIND_PAIRS: [CompetencyId, BlockId][] = [
  ['execucao', 'procrastinacao'], ['vendas', 'cobrar_valor'], ['planejamento', 'comecar_terminar'],
  ['decisao', 'medo_errar'], ['comunicacao', 'exposicao'], ['delegacao', 'autocobranca'],
];

/** Média 1–5 convertida para 0–100. */
export function dimensionScores(answers: Answers): Partial<Record<DimensionId, number>> {
  const sums: Partial<Record<DimensionId, { t: number; n: number }>> = {};
  for (const q of QUESTIONS) {
    if (q.type !== 'scale') continue;
    const v = answers[q.id];
    if (typeof v !== 'number') continue;
    // Perguntas de competência escritas "ao contrário" (ex.: centralizar) invertem a escala.
    const value = REVERSED.has(q.id) ? 6 - v : v;
    const cur = (sums[q.dim] ??= { t: 0, n: 0 });
    cur.t += value; cur.n += 1;
  }
  const out: Partial<Record<DimensionId, number>> = {};
  for (const [k, { t, n }] of Object.entries(sums) as [DimensionId, { t: number; n: number }][]) {
    out[k] = Math.round(((t / n - 1) / 4) * 100);
  }
  return out;
}

/** q30 ("se eu não fizer, ninguém faz") mede delegação no sentido inverso. */
export const REVERSED = new Set(['q30']);

const toLevel = (pct: number) => Math.max(1, Math.min(5, Math.round(1 + (pct / 100) * 4)));

export function buildGut(scores: Partial<Record<DimensionId, number>>): GutItem[] {
  const items: GutItem[] = [];
  for (const [id, score] of Object.entries(scores) as [DimensionId, number][]) {
    const d = DIMENSIONS[id];
    const gap = d.kind === 'competencia' ? 100 - score : score;
    if (gap < 50) continue; // só entram pontos de melhoria e bloqueios relevantes
    const g = toLevel(gap);
    items.push({ id, label: d.label, g, u: d.urgencia, t: d.tendencia, total: g * d.urgencia * d.tendencia, acao: d.acao });
  }
  return items.sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
}

export function computeMap(answers: Answers): MapResult {
  const scores = dimensionScores(answers);
  const all = (Object.entries(scores) as [DimensionId, number][]).map(([id, score]) => ({ id, label: DIMENSIONS[id].label, score }));
  const competencias = all.filter((d) => DIMENSIONS[d.id].kind === 'competencia').sort((a, b) => b.score - a.score);
  const bloqueios = all.filter((d) => DIMENSIONS[d.id].kind === 'bloqueio').sort((a, b) => b.score - a.score);
  const fortes = competencias.filter((c) => c.score >= 65);
  const fracas = competencias.filter((c) => c.score < 50).sort((a, b) => a.score - b.score);
  const altos = bloqueios.filter((b) => b.score >= 55);
  const gut = buildGut(scores);

  const open = (id: string) => (typeof answers[id] === 'string' ? (answers[id] as string).trim() : '');
  const oportunidades = [
    ...fortes.slice(0, 3).map((f) => DIMENSIONS[f.id].oportunidade!).filter(Boolean),
    ...(open('q40') ? [open('q40')] : []),
  ];

  const pontosCegos = BLIND_PAIRS
    .filter(([c, b]) => (scores[c] ?? 0) >= 65 && (scores[b] ?? 0) >= 55)
    .map(([c, b]) => `Você se vê bem em ${DIMENSIONS[c].label.toLowerCase()}, mas também relata ${DIMENSIONS[b].label.toLowerCase()}. Pode valer olhar para isso com calma.`);

  const forca = competencias[0];
  const atencao = altos[0] ?? fracas[0];
  const prioridade = gut[0];
  const desenvolver = fracas[0] ?? competencias.at(-1);

  const hipoteses: Hypothesis[] = [];
  if (forca) hipoteses.push({ id: 'forca', titulo: 'Principal força', texto: `Parece que ${forca.label.toLowerCase()} é um dos seus pontos mais fortes hoje.` });
  if (atencao) hipoteses.push({ id: 'atencao', titulo: 'Ponto de atenção', texto: `Suas respostas sugerem que ${atencao.label.toLowerCase()} pode estar pesando nos seus resultados.` });
  if (prioridade) hipoteses.push({ id: 'prioridade', titulo: 'Prioridade', texto: `Talvez trabalhar ${prioridade.label.toLowerCase()} agora traga o maior impacto para você.` });
  pontosCegos.forEach((t, i) => hipoteses.push({ id: `cego-${i}`, titulo: 'Possível ponto cego', texto: t }));

  return {
    answered: QUESTIONS.filter((q) => answers[q.id] !== undefined && answers[q.id] !== '').length,
    total: QUESTIONS.length,
    competencias,
    bloqueios,
    swot: {
      forcas: fortes.map((f) => f.label),
      fraquezas: fracas.map((f) => f.label),
      oportunidades,
      ameacas: altos.map((b) => b.label),
    },
    gut,
    pontosCegos,
    resumo: { forca, atencao, prioridade, desenvolver, proximaAcao: prioridade?.acao ?? (desenvolver && DIMENSIONS[desenvolver.id].acao) },
    hipoteses,
  };
}
