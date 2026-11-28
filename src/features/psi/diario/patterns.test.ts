import { describe, expect, it } from 'vitest';
import { detectPatterns } from './patterns';

const e = (dia: string, comportamentos: string[] = [], respostas: Record<string, string> = {}) => ({ dia, comportamentos, respostas });
const ids = (p: { id: string }[]) => p.map((x) => x.id);

describe('Padrões do Diário', () => {
  it('não sugere nada com poucos dados', () => {
    expect(detectPatterns([e('2026-11-27', ['Evitador'])], [], '2026-11-28')).toEqual([]);
  });
  it('comportamento repetido vira hipótese com evidências', () => {
    const p = detectPatterns([e('2026-11-26', ['Centralizador']), e('2026-11-27', ['Centralizador'])], [], '2026-11-28');
    expect(ids(p)).toContain('centralizacao');
    expect(p.find((x) => x.id === 'centralizacao')!.evidencias).toHaveLength(2);
  });
  it('avanço com prazo vem das respostas sobre o que ajudou', () => {
    const p = detectPatterns([e('2026-11-26', [], { ajudou: 'Ter um prazo' }), e('2026-11-27', [], { ajudou: 'A data marcada' })], [], '2026-11-28');
    expect(ids(p)).toContain('avanco_prazo');
  });
  it('ações atrasadas sem começar indicam dificuldade de iniciar', () => {
    const t = (nome: string) => ({ nome, status: 'nao_iniciada', prazo: '2026-11-01', motivo_nao: null });
    expect(ids(detectPatterns([], [t('a'), t('b')], '2026-11-28'))).toContain('dificuldade_iniciar');
  });
  it('pausas longas entre registros indicam ritmo irregular', () => {
    expect(ids(detectPatterns([e('2026-11-01'), e('2026-11-02'), e('2026-11-20')], [], '2026-11-28'))).toContain('inconsistencia');
  });
});
