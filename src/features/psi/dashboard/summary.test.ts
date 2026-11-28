import { describe, expect, it } from 'vitest';
import { buildDashboard } from './summary';

const base = { mapaConcluido: true, projects: [], tasks: [], indicators: [], records: [], entries: [], today: '2026-03-10' };
const proj = { id: 'p', nome: 'P', objetivo: 'o', deadline: '2026-04-01', status: 'active', planning: {}, created_at: '2026-03-01T10:00:00Z' };
const task = (o: object) => ({ id: Math.random().toString(), project_id: 'p', nome: 'a', descricao: null, prazo: null, prioridade: 'media' as const, gut_score: null, feita: false, status: 'nao_iniciada', ...o });

describe('buildDashboard', () => {
  it('guides to the map first, then the project', () => {
    expect(buildDashboard({ ...base, mapaConcluido: false }).passo).toBe('mapa');
    expect(buildDashboard(base).passo).toBe('projeto');
  });
  it('counts the project day from creation to deadline', () => {
    expect(buildDashboard({ ...base, projects: [proj] }).dia).toEqual({ atual: 10, total: 31 });
  });
  it('progress counts finished actions; next action is the highest priority open one', () => {
    const r = buildDashboard({ ...base, projects: [proj], tasks: [task({ status: 'concluida', feita: true }), task({ nome: 'baixa', prioridade: 'baixa' }), task({ nome: 'alta', prioridade: 'alta' })] });
    expect(r.progresso).toBe(33);
    expect(r.proxima?.nome).toBe('alta');
  });
  it('streak counts consecutive diary days ending today', () => {
    const entries = ['2026-03-10', '2026-03-09', '2026-03-08', '2026-03-06'].map((dia) => ({ dia, respostas: {} }));
    expect(buildDashboard({ ...base, entries }).sequencia).toBe(3);
  });
});
