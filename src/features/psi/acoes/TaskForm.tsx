import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { DIMENSIONS } from '../mapa/content';
import { FieldHelp } from '../projeto/FieldHelp';
import type { Project } from '../projeto/api';
import type { NewTask } from './api';
import { EXEMPLO } from './content';

const COMPS = Object.values(DIMENSIONS).filter((d) => d.kind === 'competencia');
const BLOCKS = Object.values(DIMENSIONS).filter((d) => d.kind !== 'competencia');
const sel = 'mt-2 h-11 w-full rounded-md border border-input bg-background px-3';

export function TaskForm({ projects, defaultProject, onSave, saving }: { projects: Project[]; defaultProject?: string; onSave: (t: NewTask) => void; saving: boolean }) {
  const [t, setT] = useState<NewTask>({ project_id: defaultProject ?? projects[0]?.id ?? '', nome: '', descricao: '', responsavel: 'Eu', data_inicio: '', prazo: '', prioridade: 'media', gut_score: null, competencia: '', bloqueio: '', indicador: '', status: 'nao_iniciada', resultado: null, comentario: null, evidencia: null });
  const set = <K extends keyof NewTask>(k: K, v: NewTask[K]) => setT((p) => ({ ...p, [k]: v }));
  const proj = projects.find((p) => p.id === t.project_id);
  const inds = (proj?.planning.indicadores ?? []).map((i) => i.nome);
  const n = (v: string | null) => (v ? v : null);

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onSave({ ...t, data_inicio: n(t.data_inicio), prazo: n(t.prazo), competencia: n(t.competencia), bloqueio: n(t.bloqueio), indicador: n(t.indicador) }); }}>
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
        <p className="font-semibold text-primary">Exemplo</p>
        <p className="mt-1"><strong>{EXEMPLO.nome}.</strong> Por quê? {EXEMPLO.porque} Como? {EXEMPLO.como} Meta: {EXEMPLO.meta}.</p>
      </div>
      <div>
        <label htmlFor="t-proj" className="font-semibold">Projeto</label>
        <select id="t-proj" required value={t.project_id} onChange={(e) => set('project_id', e.target.value)} className={sel}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="t-nome" className="font-semibold">O que fazer?</label>
        <FieldHelp f={{ oque: 'Uma ação concreta, começando com um verbo, com uma meta se der.', porque: 'Ações claras são mais fáceis de cumprir.', ruim: 'Vendas.', bom: EXEMPLO.nome }} />
        <Input id="t-nome" required value={t.nome} onChange={(e) => set('nome', e.target.value)} className="mt-2 h-11" />
      </div>
      <div>
        <label htmlFor="t-desc" className="font-semibold">Por que e como?</label>
        <FieldHelp f={{ oque: 'Para que serve e como você vai fazer.', porque: 'Lembra você do sentido da ação.', bom: `${EXEMPLO.porque} ${EXEMPLO.como}` }} />
        <Textarea id="t-desc" value={t.descricao ?? ''} onChange={(e) => set('descricao', e.target.value)} className="mt-2" />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="t-resp" className="font-semibold">Quem faz?</label>
          <Input id="t-resp" value={t.responsavel ?? ''} onChange={(e) => set('responsavel', e.target.value)} className="mt-2 h-11" />
        </div>
        <div>
          <label htmlFor="t-ini" className="font-semibold">Quando começa?</label>
          <Input id="t-ini" type="date" value={t.data_inicio ?? ''} onChange={(e) => set('data_inicio', e.target.value)} className="mt-2 h-11" />
        </div>
        <div>
          <label htmlFor="t-prazo" className="font-semibold">Até quando?</label>
          <Input id="t-prazo" type="date" value={t.prazo ?? ''} onChange={(e) => set('prazo', e.target.value)} className="mt-2 h-11" />
        </div>
      </div>
      <div>
        <p className="font-semibold">Prioridade</p>
        <div className="mt-2 flex gap-2">
          {(['alta', 'media', 'baixa'] as const).map((p) => (
            <button key={p} type="button" onClick={() => set('prioridade', p)}
              className={cn('flex-1 rounded-xl border py-2.5 text-sm font-semibold capitalize', t.prioridade === p ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{p === 'media' ? 'média' : p}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="t-comp" className="font-semibold">Competência que desenvolve</label>
          <select id="t-comp" value={t.competencia ?? ''} onChange={(e) => set('competencia', e.target.value)} className={sel}>
            <option value="">Nenhuma</option>{COMPS.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="t-bloq" className="font-semibold">Ponto de atenção que trabalha</label>
          <select id="t-bloq" value={t.bloqueio ?? ''} onChange={(e) => set('bloqueio', e.target.value)} className={sel}>
            <option value="">Nenhum</option>{BLOCKS.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="t-ind" className="font-semibold">Indicador</label>
          <select id="t-ind" value={t.indicador ?? ''} onChange={(e) => set('indicador', e.target.value)} className={sel}>
            <option value="">Nenhum</option>{inds.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>
      </div>
      <Button type="submit" disabled={!t.nome.trim() || !t.project_id || saving} className="psi-gradient-bg w-full font-bold text-primary-foreground">{saving ? 'Salvando…' : 'Criar ação'}</Button>
    </form>
  );
}
