import { describe, it, expect } from 'vitest';
import { buildGut, computeMap, dimensionScores } from './engine';

describe('Meu Mapa — cálculo', () => {
  it('converte respostas 1–5 em 0–100 por dimensão', () => {
    expect(dimensionScores({ q1: 5, q20: 5 }).execucao).toBe(100);
    expect(dimensionScores({ q1: 1, q20: 3 }).execucao).toBe(25);
  });

  it('inverte a pergunta de centralização na delegação', () => {
    expect(dimensionScores({ q30: 5 }).delegacao).toBe(0);
  });

  it('GUT ordena pelo produto gravidade × urgência × tendência e ignora o que está bem', () => {
    const gut = buildGut({ procrastinacao: 100, analise: 0, execucao: 90 });
    expect(gut.map((g) => g.id)).toEqual(['procrastinacao', 'analise']);
    expect(gut[0].total).toBe(5 * 5 * 5);
  });

  it('principal força é a competência de maior nota', () => {
    const r = computeMap({ q7: 5, q23: 5, q1: 2, q20: 2 });
    expect(r.resumo.forca?.id).toBe('vendas');
    expect(r.resumo.desenvolver?.id).toBe('execucao');
  });

  it('aponta ponto cego quando competência alta convive com bloqueio alto', () => {
    const r = computeMap({ q7: 5, q23: 5, q8: 5, q27: 5 });
    expect(r.pontosCegos.length).toBe(1);
  });
});
