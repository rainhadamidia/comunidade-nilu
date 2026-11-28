import { describe, it, expect } from 'vitest';
import { defaultMilestones, gutPriority, nextAction, projectProgress, relatedToMap, smartCheck } from './engine';

const a = (id: string, o: Partial<{ prazo: string | null; prioridade: 'alta' | 'media' | 'baixa'; gut_score: number | null; feita: boolean }> = {}) =>
  ({ id, nome: id, prazo: null, prioridade: 'media' as const, gut_score: null, feita: false, ...o });

describe('Meu Projeto — regras', () => {
  it('objetivo vago falha no SMART, objetivo bom passa no específico e mensurável', () => {
    const vago = smartCheck({ objetivo: 'Quero crescer.' });
    expect(vago.find((c) => c.id === 'especifico')!.ok).toBe(false);
    const bom = smartCheck({ objetivo: 'Quero aumentar meu faturamento mensal de R$ 30.000 para R$ 45.000 em 90 dias.', prazo: '2027-03-01' });
    expect(bom.filter((c) => ['especifico', 'mensuravel', 'prazo'].includes(c.id)).every((c) => c.ok)).toBe(true);
  });

  it('projeto de vendas relaciona comunicação, execução, negociação e consistência', () => {
    const r = relatedToMap({ objetivo: 'Aumentar vendas' }, null);
    expect(r.competencias.map((c) => c.id)).toEqual(expect.arrayContaining(['comunicacao', 'execucao', 'negociacao', 'consistencia']));
  });

  it('com Meu Mapa, só mostra pontos de atenção que a pessoa relatou', () => {
    // q8 e q27 altos = dificuldade de cobrar; procrastinação baixa
    const r = relatedToMap({ objetivo: 'Aumentar vendas' }, { q8: 5, q27: 5, q2: 1, q24: 1 });
    expect(r.atencao).toContain('Dificuldade de cobrar o valor justo');
    expect(r.atencao).not.toContain('Adiar o que é importante');
  });

  it('GUT vira prioridade alta/média/baixa', () => {
    expect(gutPriority(5, 5, 3).prioridade).toBe('alta');
    expect(gutPriority(3, 3, 3).prioridade).toBe('media');
    expect(gutPriority(1, 2, 3).prioridade).toBe('baixa');
  });

  it('próxima ação é a pendente de maior prioridade', () => {
    expect(nextAction([a('x', { feita: true, prioridade: 'alta' }), a('y'), a('z', { prioridade: 'alta' })])!.id).toBe('z');
  });

  it('progresso combina ações e marcos', () => {
    const marcos = defaultMilestones(new Date('2027-01-01T12:00:00'), '2027-04-01');
    marcos[0].feito = true;
    expect(projectProgress([a('1', { feita: true }), a('2')], marcos)).toBe(Math.round(((0.5 + 0.25) / 2) * 100));
    expect(marcos.at(-1)!.data).toBe('2027-04-01');
  });
});
