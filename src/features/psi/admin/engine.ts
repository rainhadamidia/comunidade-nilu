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

/** Nome de cada tipo de evento do histórico. */
export const TIPO_LABEL: Record<string, string> = {
  acesso: 'Acesso',
  projeto_criado: 'Projeto criado', projeto_editado: 'Projeto editado', projeto_status: 'Situação do projeto', aprendizado: 'Aprendizado',
  etapa_concluida: 'Etapa concluída', etapa_reaberta: 'Etapa reaberta',
  tarefa_criada: 'Tarefa criada', tarefa_editada: 'Tarefa editada', tarefa_atualizada: 'Tarefa atualizada', tarefa_concluida: 'Tarefa concluída', tarefa_excluida: 'Tarefa excluída',
  indicador: 'Registro de indicador', indicador_criado: 'Indicador criado', indicador_alterado: 'Indicador alterado', indicador_excluido: 'Indicador excluído',
  indicador_registro_excluido: 'Registro de indicador excluído', planejamento_indicadores: 'Indicadores do planejamento',
  diario: 'Diário de Bordo', diario_editado: 'Diário editado', diario_excluido: 'Diário excluído', padrao_resposta: 'Padrão do diário',
  mapa_iniciado: 'Meu Mapa iniciado', mapa_atualizado: 'Meu Mapa atualizado', mapa_concluido: 'Meu Mapa concluído',
  sinal_resposta: 'Sinal de atenção', mentor_vinculo: 'Mentor', mentor_ia: 'Mentor IA', cadastro: 'Cadastro', cadastro_atualizado: 'Cadastro alterado',
};

/** Filtro "tipo de atividade" da linha do tempo: cada grupo reúne os eventos de uma área do app. */
export const EVENT_GROUPS: Record<string, { label: string; tipos: string[] }> = {
  acesso: { label: 'Acessos', tipos: ['acesso'] },
  projeto: { label: 'Projetos', tipos: ['projeto_criado', 'projeto_editado', 'projeto_status', 'aprendizado'] },
  etapa: { label: 'Etapas', tipos: ['etapa_concluida', 'etapa_reaberta'] },
  tarefa: { label: 'Tarefas', tipos: ['tarefa_criada', 'tarefa_editada', 'tarefa_atualizada', 'tarefa_concluida', 'tarefa_excluida'] },
  indicador: { label: 'Indicadores', tipos: ['indicador', 'indicador_criado', 'indicador_alterado', 'indicador_excluido', 'indicador_registro_excluido', 'planejamento_indicadores'] },
  diario: { label: 'Diário de Bordo', tipos: ['diario', 'diario_editado', 'diario_excluido', 'padrao_resposta'] },
  mapa: { label: 'Meu Mapa', tipos: ['mapa_iniciado', 'mapa_atualizado', 'mapa_concluido'] },
  outros: { label: 'Outras interações', tipos: ['sinal_resposta', 'mentor_vinculo', 'mentor_ia', 'cadastro', 'cadastro_atualizado'] },
};

/** Agrupa eventos (já do mais novo para o mais antigo) por dia, no horário de Brasília. */
export function groupByDay<T extends { created_at: string }>(rows: T[]): { dia: string; rows: T[] }[] {
  const out: { dia: string; rows: T[] }[] = [];
  for (const r of rows) {
    const dia = dayInSaoPaulo(new Date(r.created_at));
    const last = out[out.length - 1];
    if (last?.dia === dia) last.rows.push(r); else out.push({ dia, rows: [r] });
  }
  return out;
}
