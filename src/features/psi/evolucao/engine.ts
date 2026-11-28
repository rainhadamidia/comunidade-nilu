export interface IndicatorLike { meta: number; valor_inicial: number }
export interface RecordLike { valor: number; data: string }

export type Trend = 'subindo' | 'estavel' | 'caindo' | 'sem_dados';

/** Progresso do inicial até a meta (funciona também quando a meta é reduzir). */
export function indicatorStats(ind: IndicatorLike, records: RecordLike[]) {
  const rs = [...records].sort((a, b) => a.data.localeCompare(b.data));
  const atual = rs.length ? rs[rs.length - 1].valor : ind.valor_inicial;
  const anterior = rs.length > 1 ? rs[rs.length - 2].valor : rs.length ? ind.valor_inicial : null;
  const span = ind.meta - ind.valor_inicial;
  const progresso = span === 0 ? (atual === ind.meta ? 100 : 0) : Math.max(0, Math.min(100, Math.round(((atual - ind.valor_inicial) / span) * 100)));
  const reduzir = span < 0;
  const falta = Math.max(0, reduzir ? atual - ind.meta : ind.meta - atual);
  let tendencia: Trend = 'sem_dados';
  if (anterior !== null) {
    const d = atual - anterior;
    const melhor = reduzir ? -d : d;
    tendencia = Math.abs(d) < 1e-9 ? 'estavel' : melhor > 0 ? 'subindo' : 'caindo';
  }
  return { atual, anterior, progresso, falta, evolucao: atual - ind.valor_inicial, tendencia, atingida: progresso >= 100 };
}

/** Dias com atividade por semana, nas últimas 4 semanas. */
export function consistency(activeDays: string[], today: string) {
  const from = new Date(new Date(today + 'T12:00:00').getTime() - 27 * 864e5).toISOString().slice(0, 10);
  const n = new Set(activeDays.filter((d) => d >= from && d <= today)).size;
  return { dias: n, porSemana: Math.round((n / 4) * 10) / 10 };
}

export interface CycleTask { status: string; created_at: string }
export interface Learning { data: string; texto: string }

/** Ciclos: cada aprendizado registrado fecha um ciclo; o atual é o que está aberto. */
export function splitCycles<T extends CycleTask>(tasks: T[], learnings: Learning[]) {
  const ends = [...learnings].sort((a, b) => a.data.localeCompare(b.data));
  const cycles: { numero: number; fim: string | null; aprendizado: string | null; tasks: T[] }[] = [];
  let start = '';
  ends.forEach((l, i) => {
    cycles.push({ numero: i + 1, fim: l.data, aprendizado: l.texto, tasks: tasks.filter((t) => t.created_at > start && t.created_at <= l.data) });
    start = l.data;
  });
  cycles.push({ numero: ends.length + 1, fim: null, aprendizado: null, tasks: tasks.filter((t) => t.created_at > start) });
  return cycles;
}

export const fmtNum = (v: number, unidade: string) => {
  const s = v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  return unidade === 'R$' ? `R$ ${s}` : unidade ? `${s} ${unidade}` : s;
};
