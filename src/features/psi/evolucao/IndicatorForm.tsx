import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Project } from '../projeto/api';
import type { NewIndicator } from './api';
import { FREQ, GUIA, TEMPLATES, type Freq } from './content';

export function IndicatorForm({ projects, onSave, saving }: { projects: Project[]; onSave: (n: NewIndicator) => void; saving: boolean }) {
  const [n, setN] = useState<NewIndicator>({ project_id: projects[0]?.id ?? null, nome: '', descricao: '', mede: '', unidade: '', meta: 0, valor_inicial: 0, frequencia: 'semanal' });
  const [ex, setEx] = useState<string>('');
  const set = <K extends keyof NewIndicator>(k: K, v: NewIndicator[K]) => setN((p) => ({ ...p, [k]: v }));
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onSave(n); }}>
      <details className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm" open>
        <summary className="cursor-pointer font-semibold text-primary">Entenda em 1 minuto</summary>
        <dl className="mt-3 space-y-2">{GUIA.map((g) => <div key={g.t}><dt className="font-semibold">{g.t}</dt><dd className="text-muted-foreground">{g.d}</dd></div>)}</dl>
      </details>
      <div>
        <p className="font-semibold">Começar de um exemplo</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button key={t.nome} type="button" onClick={() => { setN((p) => ({ ...p, nome: t.nome, descricao: t.descricao, mede: t.mede, unidade: t.unidade, meta: t.meta, valor_inicial: t.valor_inicial, frequencia: t.frequencia })); setEx(t.exemplo); }}
              className={cn('rounded-full border px-3 py-1.5 text-sm font-semibold', n.nome === t.nome ? 'border-primary bg-primary/15 text-primary' : 'border-border')}>{t.nome}</button>
          ))}
        </div>
        {ex && <p className="mt-2 text-sm text-muted-foreground">Exemplo de registro: {ex}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Nome<Input required value={n.nome} onChange={(e) => set('nome', e.target.value)} className="mt-1 h-11" placeholder="Ex.: Contatos comerciais" /></label>
        <label className="text-sm font-semibold">O que mede<Input value={n.mede ?? ''} onChange={(e) => set('mede', e.target.value)} className="mt-1 h-11" placeholder="Ex.: Contatos por semana" /></label>
      </div>
      <label className="block text-sm font-semibold">Descrição<Input value={n.descricao ?? ''} onChange={(e) => set('descricao', e.target.value)} className="mt-1 h-11" placeholder="Ex.: Pessoas abordadas na semana" /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-semibold">Unidade<Input value={n.unidade} onChange={(e) => set('unidade', e.target.value)} className="mt-1 h-11" placeholder="R$, contatos, dias…" /></label>
        <label className="text-sm font-semibold">Valor inicial<Input type="number" step="any" required value={n.valor_inicial} onChange={(e) => set('valor_inicial', Number(e.target.value))} className="mt-1 h-11" /></label>
        <label className="text-sm font-semibold">Meta<Input type="number" step="any" required value={n.meta} onChange={(e) => set('meta', Number(e.target.value))} className="mt-1 h-11" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Atualizar<select value={n.frequencia} onChange={(e) => set('frequencia', e.target.value as Freq)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3">{Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-sm font-semibold">Projeto<select value={n.project_id ?? ''} onChange={(e) => set('project_id', e.target.value || null)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3"><option value="">Nenhum</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
      </div>
      <Button type="submit" disabled={!n.nome.trim() || n.meta === n.valor_inicial || saving} className="psi-gradient-bg w-full font-bold text-primary-foreground">{saving ? 'Salvando…' : 'Criar indicador'}</Button>
    </form>
  );
}

export function RecordForm({ unidade, exemplo, onSave, saving }: { unidade: string; exemplo: string; onSave: (r: { valor: number; data: string; nota: string | null }) => void; saving: boolean }) {
  const [valor, setValor] = useState('');
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [nota, setNota] = useState('');
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave({ valor: Number(valor), data, nota: nota || null }); }}>
      <p className="text-sm text-muted-foreground">{exemplo}</p>
      <label className="block text-sm font-semibold">Valor{unidade ? ` (${unidade})` : ''}<Input autoFocus type="number" step="any" required value={valor} onChange={(e) => setValor(e.target.value)} className="mt-1 h-12 text-lg" /></label>
      <label className="block text-sm font-semibold">Data<Input type="date" value={data} onChange={(e) => setData(e.target.value)} className="mt-1 h-11" /></label>
      <label className="block text-sm font-semibold">Observação (opcional)<Input value={nota} onChange={(e) => setNota(e.target.value)} className="mt-1 h-11" placeholder="Ex.: semana com feriado" /></label>
      <Button type="submit" disabled={valor === '' || saving} className="psi-gradient-bg w-full font-bold text-primary-foreground">{saving ? 'Salvando…' : 'Salvar resultado'}</Button>
    </form>
  );
}
