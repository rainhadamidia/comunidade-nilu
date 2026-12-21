/** Regras do painel administrativo (sem acesso a dados, testadas). */

/** Considera online quem enviou sinal de uso nos últimos 2 minutos. */
export const ONLINE_WINDOW_MS = 120_000;
export const isOnline = (ultimoSinal: string | null | undefined, now: number) =>
  !!ultimoSinal && now - new Date(ultimoSinal).getTime() <= ONLINE_WINDOW_MS;

export function fmtDuration(seconds: number): string {
  const min = Math.floor((seconds || 0) / 60);
  if (min < 1) return seconds > 0 ? 'menos de 1min' : '0min';
  const h = Math.floor(min / 60);
  return h ? `${h}h ${String(min % 60).padStart(2, '0')}min` : `${min}min`;
}

export type TaskSituation = 'concluida' | 'pendente' | 'atrasada' | 'nao_concluida';
export const SITUATION_LABEL: Record<TaskSituation, string> = {
  concluida: 'Concluída', pendente: 'Pendente', atrasada: 'Atrasada', nao_concluida: 'Encerrada sem concluir',
};

/** Mesma regra do relatório no banco: atrasada = ainda aberta com prazo anterior a hoje (AAAA-MM-DD). */
export function taskSituation(status: string, prazo: string | null, today: string): TaskSituation {
  if (status === 'concluida') return 'concluida';
  if (status === 'parcial' || status === 'nao_realizada') return 'nao_concluida';
  return prazo && prazo < today ? 'atrasada' : 'pendente';
}

const SP = 'America/Sao_Paulo';
export const dayInSaoPaulo = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: SP });

/** Período padrão: últimos 30 dias, incluindo hoje. */
export function defaultPeriod(now: Date): { de: string; ate: string } {
  return { de: dayInSaoPaulo(new Date(now.getTime() - 29 * 86_400_000)), ate: dayInSaoPaulo(now) };
}
export const isDay = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

type Cell = string | number | null | undefined;
function csvCell(v: Cell): string {
  let s = v == null ? '' : String(v);
  // Evita que planilhas executem texto digitado por usuários como fórmula.
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
/** CSV com ponto e vírgula e marca de acentuação, que abre direto no Excel em português. */
export function toCsv(headers: string[], rows: Cell[][]): string {
  return '\uFEFF' + [headers, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
}
