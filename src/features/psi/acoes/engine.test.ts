import { describe, expect, it } from 'vitest';
import { checkSummary, pdcaPhase, viewsFor } from './engine';

const T = '2026-11-28';
const t = (status: any, prazo: string | null = null, data_inicio: string | null = null) => ({ status, prazo, data_inicio });

describe('Minhas Ações', () => {
  it('classifica hoje, atrasadas, próximas, andamento, concluídas e bloqueadas', () => {
    expect(viewsFor(t('nao_iniciada', T), T)).toEqual(['hoje']);
    expect(viewsFor(t('nao_iniciada', '2026-11-20'), T)).toEqual(['atrasadas']);
    expect(viewsFor(t('nao_iniciada', '2026-12-05'), T)).toEqual(['proximas']);
    expect(viewsFor(t('em_andamento', '2026-12-05', '2026-11-25'), T)).toEqual(['andamento', 'hoje']);
    expect(viewsFor(t('parcial', '2026-11-20'), T)).toEqual(['concluidas']);
    expect(viewsFor(t('bloqueada', '2026-11-20'), T)).toEqual(['bloqueadas']);
  });
  it('indica a fase do ciclo', () => {
    expect(pdcaPhase([])).toBe('plan');
    expect(pdcaPhase([t('concluida'), t('em_andamento')])).toBe('do');
    expect(pdcaPhase([t('concluida'), t('concluida')])).toBe('check');
    expect(pdcaPhase([t('concluida'), t('nao_realizada')])).toBe('act');
  });
  it('compara planejado com realizado (parcial vale meia)', () => {
    const s = checkSummary([t('concluida'), t('parcial'), t('nao_realizada'), t('nao_iniciada')]);
    expect(s.planejadas).toBe(4);
    expect(s.taxa).toBe(38);
  });
});
