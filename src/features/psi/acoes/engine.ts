import type { ActionStatus, PdcaId, ViewId } from './content';

export interface TaskLike { status: ActionStatus; prazo: string | null; data_inicio: string | null }

export const isOpen = (s: ActionStatus) => s === 'nao_iniciada' || s === 'em_andamento';

/** Em quais visualizações a tarefa aparece. `today` no formato AAAA-MM-DD. */
export function viewsFor(t: TaskLike, today: string): ViewId[] {
  if (t.status === 'bloqueada') return ['bloqueadas'];
  if (!isOpen(t.status)) return ['concluidas'];
  const v: ViewId[] = [];
  if (t.status === 'em_andamento') v.push('andamento');
  if (t.prazo && t.prazo < today) v.push('atrasadas');
  else if (t.prazo === today || (t.data_inicio && t.data_inicio <= today && (!t.prazo || t.prazo >= today))) v.push('hoje');
  else v.push('proximas');
  return v;
}

/** Fase atual do ciclo para um projeto, a partir das suas ações. */
export function pdcaPhase(tasks: TaskLike[]): PdcaId {
  if (tasks.length === 0) return 'plan';
  if (tasks.some((t) => t.status === 'bloqueada' || t.status === 'nao_realizada' || t.status === 'parcial')) return 'act';
  if (tasks.every((t) => !isOpen(t.status))) return 'check';
  return 'do';
}

/** Planejado x realizado. Parcial conta meia ação. */
export function checkSummary(tasks: TaskLike[]) {
  const c = (s: ActionStatus) => tasks.filter((t) => t.status === s).length;
  const concluidas = c('concluida'), parciais = c('parcial'), naoRealizadas = c('nao_realizada');
  const planejadas = tasks.length;
  const taxa = planejadas ? Math.round(((concluidas + parciais * 0.5) / planejadas) * 100) : 0;
  return { planejadas, concluidas, parciais, naoRealizadas, bloqueadas: c('bloqueada'), abertas: tasks.filter((t) => isOpen(t.status)).length, taxa };
}

export const todayISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
