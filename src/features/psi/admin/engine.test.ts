import { describe, expect, it } from 'vitest';
import { defaultPeriod, fmtDuration, isOnline, taskSituation, toCsv } from './engine';

describe('painel administrativo', () => {
  it('online só com sinal de uso nos últimos 2 minutos', () => {
    const now = Date.parse('2026-12-21T12:00:00Z');
    expect(isOnline('2026-12-21T11:59:00Z', now)).toBe(true);
    expect(isOnline('2026-12-21T11:57:00Z', now)).toBe(false);
    expect(isOnline(null, now)).toBe(false);
  });
  it('classifica tarefas em concluída, pendente e atrasada', () => {
    const hoje = '2026-12-21';
    expect(taskSituation('concluida', '2026-12-01', hoje)).toBe('concluida');
    expect(taskSituation('em_andamento', '2026-12-20', hoje)).toBe('atrasada');
    expect(taskSituation('nao_iniciada', '2026-12-21', hoje)).toBe('pendente');
    expect(taskSituation('nao_iniciada', null, hoje)).toBe('pendente');
    expect(taskSituation('bloqueada', '2026-12-01', hoje)).toBe('atrasada');
    expect(taskSituation('nao_realizada', '2026-12-01', hoje)).toBe('nao_concluida');
  });
  it('formata o tempo de uso', () => {
    expect(fmtDuration(0)).toBe('0min');
    expect(fmtDuration(45)).toBe('menos de 1min');
    expect(fmtDuration(600)).toBe('10min');
    expect(fmtDuration(7500)).toBe('2h 05min');
  });
  it('período padrão cobre 30 dias até hoje', () => {
    expect(defaultPeriod(new Date('2026-12-21T15:00:00Z'))).toEqual({ de: '2026-11-22', ate: '2026-12-21' });
  });
  it('gera CSV seguro', () => {
    const csv = toCsv(['Nome', 'Tempo'], [['Ana; "Bia"', 5], ['=SOMA(A1)', null]]);
    expect(csv).toBe('\uFEFFNome;Tempo\r\n"Ana; ""Bia""";5\r\n\'=SOMA(A1);');
  });
});
