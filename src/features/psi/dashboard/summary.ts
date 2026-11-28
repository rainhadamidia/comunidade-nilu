import { nextAction, projectProgress, type Planning } from '../projeto/engine';
import { indicatorStats, type IndicatorLike, type RecordLike } from '../evolucao/engine';

export interface DashProject { id: string; nome: string; objetivo: string; deadline: string | null; status: string; planning: Planning; created_at: string }
export interface DashTask { id: string; project_id: string; nome: string; descricao: string | null; prazo: string | null; prioridade: 'alta' | 'media' | 'baixa'; gut_score: number | null; feita: boolean; status: string; orientacao?: string | null }
export interface DashIndicator extends IndicatorLike { id: string; nome: string; unidade: string }
export interface DashEntry { dia: string; respostas: Record<string, string> }

const DAY = 864e5;
const d12 = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00').getTime();

/** Monta o painel a partir dos dados reais do participante. `today` em AAAA-MM-DD. */
export function buildDashboard(input: {
  mapaConcluido: boolean; projects: DashProject[]; tasks: DashTask[];
  indicators: DashIndicator[]; records: (RecordLike & { indicator_id: string })[]; entries: DashEntry[]; today: string;
}) {
  const { projects, tasks, indicators, records, entries, today } = input;
  const projeto = projects.find((p) => p.status === 'active') ?? projects[0] ?? null;
  const pTasks = projeto ? tasks.filter((t) => t.project_id === projeto.id) : [];
  const progresso = projeto ? projectProgress(pTasks, projeto.planning?.marcos ?? []) : 0;
  let dia: { atual: number; total: number } | null = null;
  if (projeto?.deadline) {
    const total = Math.max(1, Math.round((d12(projeto.deadline) - d12(projeto.created_at)) / DAY));
    dia = { atual: Math.min(total, Math.max(1, Math.round((d12(today) - d12(projeto.created_at)) / DAY) + 1)), total };
  }
  const abertas = tasks.filter((t) => t.status === 'nao_iniciada' || t.status === 'em_andamento');
  const proxima = nextAction(abertas.map((t) => ({ ...t, feita: false }))) ?? null;
  const hoje = tasks.filter((t) => t.status === 'em_andamento' || t.prazo === today || (t.prazo !== null && t.prazo < today && (t.status === 'nao_iniciada'))).slice(0, 5);
  const inds = indicators.slice(0, 3).map((i) => ({ ...i, ...indicatorStats(i, records.filter((r) => r.indicator_id === i.id)) }));
  const ultimo = entries.length ? [...entries].sort((a, b) => b.dia.localeCompare(a.dia))[0] : null;
  // Dias com registro no diário, por semana (6 semanas, a última é a atual).
  const semanas = Array.from({ length: 6 }, (_, i) => {
    const fim = d12(today) - (5 - i) * 7 * DAY;
    return new Set(entries.filter((e) => { const t = d12(e.dia); return t <= fim && t > fim - 7 * DAY; }).map((e) => e.dia)).size;
  });
  let sequencia = 0;
  const dias = new Set(entries.map((e) => e.dia));
  for (let t = d12(today); dias.has(new Date(t).toISOString().slice(0, 10)) || (sequencia === 0 && t === d12(today)); t -= DAY) {
    if (dias.has(new Date(t).toISOString().slice(0, 10))) sequencia++; else if (t !== d12(today)) break;
  }
  const concluidas = tasks.filter((t) => t.status === 'concluida').length;
  const conquistas = [
    input.mapaConcluido && { emoji: '🧭', titulo: 'Mapa concluído' },
    projeto && { emoji: '🎯', titulo: 'Projeto criado' },
    concluidas > 0 && { emoji: '✅', titulo: `${concluidas} ${concluidas === 1 ? 'ação concluída' : 'ações concluídas'}` },
    sequencia >= 2 && { emoji: '🔥', titulo: `${sequencia} dias seguidos no diário` },
    inds.some((i) => i.atingida) && { emoji: '📈', titulo: 'Meta de indicador alcançada' },
  ].filter(Boolean) as { emoji: string; titulo: string }[];
  const passo = !input.mapaConcluido ? 'mapa' : !projeto ? 'projeto' : !tasks.length ? 'acoes' : null;
  return { projeto, progresso, dia, proxima, hoje, inds, ultimo, semanas, sequencia, conquistas, passo };
}
