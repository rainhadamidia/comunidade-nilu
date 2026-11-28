/** Regras do ambiente do mentor: status, alertas e briefing. Regras fixas — a IA futura deve devolver o mesmo formato (Briefing). */
export interface MTask { id: string; nome: string; status: string; prazo: string | null; resultado: string | null; motivo_nao: string | null; bloqueio: string | null; status_changed_at: string | null; created_at: string; project_id: string }
export interface MSession { data: string; acoes_combinadas: string | null; prazos: string | null; bloqueios: string | null; proxima_sessao: string | null }

const DAY = 86400000;
export const daysBetween = (fromISO: string, today: string) => Math.floor((Date.parse(today.slice(0, 10)) - Date.parse(fromISO.slice(0, 10))) / DAY);
const OPEN = new Set(['nao_iniciada', 'em_andamento']);

export function overdueTasks<T extends MTask>(tasks: T[], today: string) {
  return tasks.filter((t) => OPEN.has(t.status) && !!t.prazo && t.prazo < today);
}

/** Atividade mais recente entre todas as datas do participante. */
export function lastActivity(dates: (string | null | undefined)[]) {
  const v = dates.filter(Boolean) as string[];
  return v.length ? v.reduce((a, b) => (a > b ? a : b)) : null;
}

export type Level = 'alto' | 'medio';
export interface Alert { id: string; nivel: Level; texto: string }

export const INACTIVE_DAYS = 7;
export const STAGNANT_DAYS = 14;

export function participantAlerts(p: { last: string | null; tasks: MTask[]; hasActiveProject: boolean }, today: string): Alert[] {
  const out: Alert[] = [];
  const idle = p.last ? daysBetween(p.last, today) : null;
  if (idle === null) out.push({ id: 'nunca', nivel: 'medio', texto: 'Ainda não registrou nenhuma atividade.' });
  else if (idle >= INACTIVE_DAYS) out.push({ id: 'inativo', nivel: 'alto', texto: `Sem atividade há ${idle} dias.` });
  const late = overdueTasks(p.tasks, today).length;
  if (late) out.push({ id: 'atraso', nivel: late >= 3 ? 'alto' : 'medio', texto: `${late} ${late === 1 ? 'ação atrasada' : 'ações atrasadas'}.` });
  const blocked = p.tasks.filter((t) => t.status === 'bloqueada').length;
  if (blocked) out.push({ id: 'bloqueio', nivel: 'alto', texto: `${blocked} ${blocked === 1 ? 'ação bloqueada' : 'ações bloqueadas'}.` });
  const notDone = p.tasks.filter((t) => t.status === 'nao_realizada' && t.status_changed_at && daysBetween(t.status_changed_at, today) <= 30).length;
  if (notDone >= 3) out.push({ id: 'nao_realizadas', nivel: 'medio', texto: `${notDone} ações não realizadas no último mês.` });
  if (isStagnant(p, today)) out.push({ id: 'estagnado', nivel: 'alto', texto: `Projeto sem avanço há mais de ${STAGNANT_DAYS} dias.` });
  return out;
}

/** Projeto ativo cujas ações não mudam de situação há STAGNANT_DAYS dias. */
export function isStagnant(p: { tasks: MTask[]; hasActiveProject: boolean }, today: string) {
  if (!p.hasActiveProject) return false;
  const moved = lastActivity(p.tasks.map((t) => t.status_changed_at ?? t.created_at));
  return !moved || daysBetween(moved, today) > STAGNANT_DAYS;
}

export type PStatus = 'pendente' | 'sem_atividade' | 'atencao' | 'em_dia';
export function participantStatus(alerts: Alert[]): PStatus {
  if (alerts.some((a) => a.id === 'inativo' || a.id === 'nunca')) return 'sem_atividade';
  if (alerts.some((a) => a.nivel === 'alto') || alerts.length >= 2) return 'atencao';
  return 'em_dia';
}

export interface Briefing {
  fonte: 'regras' | 'ia';
  desde: string | null;
  combinado: string | null;
  executadas: { nome: string; resultado: string | null }[];
  naoExecutadas: { nome: string; motivo: string | null }[];
  bloqueios: string[];
  prioridades: { nome: string; prazo: string | null }[];
}

/** Prepara a sessão: compara o combinado na última sessão com o que aconteceu desde então. */
export function buildBriefing(tasks: MTask[], last: MSession | null, today: string): Briefing {
  const since = last?.data ?? null;
  const changedSince = (t: MTask) => !since || (t.status_changed_at ?? t.created_at).slice(0, 10) >= since;
  const executadas = tasks.filter((t) => (t.status === 'concluida' || t.status === 'parcial') && changedSince(t)).map((t) => ({ nome: t.nome, resultado: t.resultado }));
  const late = new Set(overdueTasks(tasks, today).map((t) => t.id));
  const naoExecutadas = tasks.filter((t) => ((t.status === 'nao_realizada' || t.status === 'bloqueada') && changedSince(t)) || late.has(t.id))
    .map((t) => ({ nome: t.nome, motivo: t.motivo_nao ?? (late.has(t.id) ? 'Prazo vencido' : null) }));
  const bloqueios = [...new Set(tasks.filter((t) => changedSince(t)).flatMap((t) => [t.bloqueio, t.status === 'bloqueada' ? t.motivo_nao : null]).filter(Boolean) as string[])];
  const prioridades = tasks.filter((t) => OPEN.has(t.status)).sort((a, b) => (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999')).slice(0, 3).map((t) => ({ nome: t.nome, prazo: t.prazo }));
  return { fonte: 'regras', desde: since, combinado: last?.acoes_combinadas ?? null, executadas, naoExecutadas, bloqueios, prioridades };
}
