import { describe, expect, it } from 'vitest';
import { behaviorResultLinks, detectSignals, type STask } from './signals';

const today = '2026-11-28';
const t = (o: Partial<STask>): STask => ({ nome: 'A', status: 'nao_iniciada', prazo: null, created_at: '2026-11-20', status_changed_at: '2026-11-20', motivo_nao: null, bloqueio: null, ...o });
const ids = (x: { id: string }[]) => x.map((s) => s.id);

describe('sinais comportamentais', () => {
  it('baixa execução: 8 planejadas e 2 concluídas em 14 dias', () => {
    const tasks = [...Array(6)].map(() => t({})).concat([t({ status: 'concluida' }), t({ status: 'concluida' })]);
    const s = detectSignals({ tasks, entries: [], project: null, lastActivity: today }, today);
    expect(s.find((x) => x.id === 'baixa_execucao')?.evidencias[0]).toBe('8 ações planejadas e 2 concluídas nas últimas duas semanas.');
  });
  it('não dispara sem evidência suficiente', () => {
    expect(detectSignals({ tasks: [t({ status: 'concluida' })], entries: [], project: null, lastActivity: today }, today)).toEqual([]);
  });
  it('queda de atividade após 7 dias', () => {
    expect(ids(detectSignals({ tasks: [], entries: [], project: null, lastActivity: '2026-11-20' }, today))).toContain('queda_atividade');
  });
  it('meta incompatível quando o prazo corre bem mais que o progresso', () => {
    const s = detectSignals({ tasks: [t({ status_changed_at: today })], entries: [], project: { nome: 'P', created_at: '2026-10-29', deadline: '2026-12-28', progresso: 10 }, lastActivity: today }, today);
    expect(ids(s)).toContain('meta_incompativel');
  });
  it('bloqueio recorrente', () => {
    const s = detectSignals({ tasks: [t({ bloqueio: 'Falta de tempo' }), t({ bloqueio: 'Falta de tempo' })], entries: [], project: null, lastActivity: today }, today);
    expect(s.find((x) => x.id === 'bloqueio_recorrente')?.evidencias).toEqual(['“Falta de tempo” apareceu 2 vezes.']);
  });
  it('associação comportamento-resultado só com dados suficientes', () => {
    const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06'];
    const entries = days.map((dia, i) => ({ dia, respostas: {}, comportamentos: i < 3 ? ['Focado'] : [] }));
    const tasks = days.slice(0, 3).map((d) => t({ status: 'concluida', status_changed_at: d }));
    expect(behaviorResultLinks(entries, tasks)[0]).toContain('100% dos dias marcados como “Focado”');
    expect(behaviorResultLinks(entries.slice(0, 4), tasks)).toEqual([]);
  });
});
