import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { DIMENSIONS } from '../mapa/content';
import { gutPriority } from './engine';
import { FieldHelp } from './FieldHelp';
import type { Action } from './api';

type NewAction = Omit<Action, 'id' | 'project_id' | 'feita'>;
const COMPS = Object.values(DIMENSIONS).filter((d) => d.kind === 'competencia');
const GUT_Q = [
  { k: 'g', label: 'Se não fizer, o quanto atrapalha o projeto?' },
  { k: 'u', label: 'O quanto é urgente?' },
  { k: 't', label: 'Se esperar, o quanto piora?' },
] as const;

export function ActionForm({ indicadores, suggested, onSave, saving }: { indicadores: string[]; suggested: string[]; onSave: (a: NewAction) => void; saving: boolean }) {
  const [a, setA] = useState<NewAction>({ nome: '', descricao: '', responsavel: 'Eu', prazo: '', prioridade: 'media', gut_score: null, competencia: suggested[0] ?? '', indicador: '' });
  const [gut, setGut] = useState<Record<string, number>>({});
  const [showGut, setShowGut] = useState(false);
  const set = <K extends keyof NewAction>(k: K, v: NewAction[K]) => setA((p) => ({ ...p, [k]: v }));
  const setG = (k: string, v: number) => {
    const n = { ...gut, [k]: v }; setGut(n);
    if (n.g && n.u && n.t) { const r = gutPriority(n.g, n.u, n.t); setA((p) => ({ ...p, prioridade: r.prioridade, gut_score: r.score })); }
  };

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onSave({ ...a, prazo: a.prazo || null, indicador: a.indicador || null, competencia: a.competencia || null }); }}>
      <div>
        <label htmlFor="a-nome" className="font-semibold">O que fazer?</label>
        <FieldHelp f={{ oque: 'Uma ação concreta, que começa com um verbo.', porque: 'Ações claras são mais fáceis de cumprir.', ruim: 'Vendas.', bom: 'Ligar para 10 clientes antigos oferecendo o novo pacote.' }} />
        <Input id="a-nome" required value={a.nome} onChange={(e) => set('nome', e.target.value)} className="mt-2 h-11" />
      </div>
      <div>
        <label htmlFor="a-desc" className="font-semibold">Por que e como?</label>
        <FieldHelp f={{ oque: 'Explique em poucas palavras como vai fazer e por que ajuda o projeto.', porque: 'Lembra você do sentido da ação quando bater a preguiça.', bom: 'Usando a lista do CRM, 2 ligações por dia. Clientes antigos compram mais fácil.' }} />
        <Textarea id="a-desc" value={a.descricao ?? ''} onChange={(e) => set('descricao', e.target.value)} className="mt-2" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="a-resp" className="font-semibold">Quem faz?</label>
          <FieldHelp f={{ oque: 'Você ou outra pessoa.', porque: 'Toda ação precisa de um dono.', bom: 'Eu / Júlia (assistente)' }} />
          <Input id="a-resp" value={a.responsavel ?? ''} onChange={(e) => set('responsavel', e.target.value)} className="mt-2 h-11" />
        </div>
        <div>
          <label htmlFor="a-prazo" className="font-semibold">Até quando?</label>
          <FieldHelp f={{ oque: 'Uma data para concluir.', porque: 'Sem data, a ação vira intenção.', bom: 'Sexta-feira desta semana.' }} />
          <Input id="a-prazo" type="date" value={a.prazo ?? ''} onChange={(e) => set('prazo', e.target.value)} className="mt-2 h-11" />
        </div>
      </div>

      <div>
        <p className="font-semibold">Prioridade</p>
        <div className="mt-2 flex gap-2">
          {(['alta', 'media', 'baixa'] as const).map((p) => (
            <button key={p} type="button" onClick={() => { set('prioridade', p); set('gut_score', null); }}
              className={cn('flex-1 rounded-xl border py-2.5 text-sm font-semibold capitalize', a.prioridade === p ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{p === 'media' ? 'média' : p}</button>
          ))}
        </div>
        <button type="button" onClick={() => setShowGut(!showGut)} className="mt-2 text-xs font-semibold text-primary">{showGut ? 'Fechar' : 'Me ajude a decidir'}</button>
        {showGut && (
          <div className="mt-3 space-y-3 rounded-xl border border-border p-4">
            {GUT_Q.map((q) => (
              <div key={q.k}>
                <p className="text-sm">{q.label}</p>
                <div className="mt-1.5 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" aria-label={`${q.label} ${n}`} onClick={() => setG(q.k, n)}
                      className={cn('h-9 flex-1 rounded-lg border text-sm font-bold', gut[q.k] === n ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{n}</button>
                  ))}
                </div>
              </div>
            ))}
            {a.gut_score && <p className="text-sm text-muted-foreground">Sugestão: prioridade <strong className="text-foreground">{a.prioridade === 'media' ? 'média' : a.prioridade}</strong> (nota {a.gut_score} de 125).</p>}
          </div>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="a-comp" className="font-semibold">Competência que desenvolve</label>
          <select id="a-comp" value={a.competencia ?? ''} onChange={(e) => set('competencia', e.target.value)} className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3">
            <option value="">Nenhuma</option>
            {COMPS.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="a-ind" className="font-semibold">Indicador associado</label>
          <select id="a-ind" value={a.indicador ?? ''} onChange={(e) => set('indicador', e.target.value)} className="mt-2 h-11 w-full rounded-md border border-input bg-background px-3">
            <option value="">Nenhum</option>
            {indicadores.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>
      </div>
      <Button type="submit" disabled={!a.nome.trim() || saving} className="psi-gradient-bg w-full font-bold text-primary-foreground">{saving ? 'Salvando…' : 'Adicionar ação'}</Button>
    </form>
  );
}
