import { describe, expect, it } from 'vitest';
import { consistency, indicatorStats, splitCycles } from './engine';

describe('Minha Evolução', () => {
  it('faturamento 30k → meta 45k, atual 36k = 40% e faltam 9k', () => {
    const s = indicatorStats({ valor_inicial: 30000, meta: 45000 }, [{ valor: 36000, data: '2026-11-01' }]);
    expect(s.progresso).toBe(40); expect(s.falta).toBe(9000); expect(s.tendencia).toBe('subindo');
  });
  it('contatos: meta 25, atual 12 = 48%', () => {
    expect(indicatorStats({ valor_inicial: 0, meta: 25 }, [{ valor: 12, data: '2026-11-01' }]).progresso).toBe(48);
  });
  it('tendência compara com o registro anterior; meta de reduzir inverte', () => {
    expect(indicatorStats({ valor_inicial: 0, meta: 3 }, [{ valor: 2, data: '2026-11-01' }, { valor: 1, data: '2026-11-08' }]).tendencia).toBe('caindo');
    const r = indicatorStats({ valor_inicial: 100, meta: 80 }, [{ valor: 90, data: '2026-11-01' }]);
    expect(r.progresso).toBe(50); expect(r.tendencia).toBe('subindo');
  });
  it('sem registros usa o valor inicial', () => {
    expect(indicatorStats({ valor_inicial: 5, meta: 10 }, []).progresso).toBe(0);
  });
  it('consistência = dias ativos por semana nas últimas 4 semanas', () => {
    expect(consistency(['2026-11-28', '2026-11-27', '2026-11-27', '2026-10-01'], '2026-11-28')).toEqual({ dias: 2, porSemana: 0.5 });
  });
  it('cada aprendizado fecha um ciclo', () => {
    const c = splitCycles([{ status: 'concluida', created_at: '2026-11-01' }, { status: 'nao_iniciada', created_at: '2026-11-20' }], [{ data: '2026-11-10', texto: 'x' }]);
    expect(c).toHaveLength(2); expect(c[0].tasks).toHaveLength(1); expect(c[1].tasks).toHaveLength(1);
  });
});
