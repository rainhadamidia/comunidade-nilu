import { describe, expect, it } from 'vitest';
import { buildBriefing, isStagnant, participantAlerts, participantStatus, type MTask } from './engine';

const t = (o: Partial<MTask>): MTask => ({ id: Math.random().toString(), nome: 'A', status: 'nao_iniciada', prazo: null, resultado: null, motivo_nao: null, bloqueio: null, status_changed_at: '2026-11-20', created_at: '2026-11-01', project_id: 'p', ...o });
const today = '2026-11-28';

describe('mentor engine', () => {
  it('marca sem atividade após 7 dias', () => {
    const a = participantAlerts({ last: '2026-11-20', tasks: [], hasActiveProject: false }, today);
    expect(participantStatus(a)).toBe('sem_atividade');
    expect(participantStatus(participantAlerts({ last: '2026-11-25', tasks: [], hasActiveProject: false }, today))).toBe('em_dia');
  });
  it('conta ações atrasadas apenas abertas com prazo vencido', () => {
    const a = participantAlerts({ last: today, tasks: [t({ prazo: '2026-11-27' }), t({ prazo: '2026-11-27', status: 'concluida' }), t({ prazo: '2026-12-01' })], hasActiveProject: false }, today);
    expect(a.find((x) => x.id === 'atraso')?.texto).toBe('1 ação atrasada.');
  });
  it('projeto estagnado quando nada muda há mais de 14 dias', () => {
    expect(isStagnant({ hasActiveProject: true, tasks: [t({ status_changed_at: '2026-11-10' })] }, today)).toBe(true);
    expect(isStagnant({ hasActiveProject: true, tasks: [t({ status_changed_at: '2026-11-20' })] }, today)).toBe(false);
    expect(isStagnant({ hasActiveProject: true, tasks: [] }, today)).toBe(true);
  });
  it('briefing separa executado e não executado desde a última sessão', () => {
    const b = buildBriefing([
      t({ nome: 'Feita', status: 'concluida', resultado: '3 vendas', status_changed_at: '2026-11-22' }),
      t({ nome: 'Antiga', status: 'concluida', status_changed_at: '2026-11-01' }),
      t({ nome: 'Falhou', status: 'nao_realizada', motivo_nao: 'Faltou tempo', status_changed_at: '2026-11-23' }),
      t({ nome: 'Atrasada', prazo: '2026-11-25' }),
    ], { data: '2026-11-15', acoes_combinadas: 'Ligar para 5 clientes', prazos: null, bloqueios: null, proxima_sessao: null }, today);
    expect(b.executadas.map((x) => x.nome)).toEqual(['Feita']);
    expect(b.naoExecutadas.map((x) => x.nome)).toEqual(['Falhou', 'Atrasada']);
    expect(b.combinado).toBe('Ligar para 5 clientes');
    expect(b.prioridades[0].nome).toBe('Atrasada');
  });
});
