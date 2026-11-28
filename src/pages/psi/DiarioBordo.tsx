import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, NotebookPen, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { PsiPageHeader } from '@/features/psi/components/PsiPageHeader';
import { useProjects } from '@/features/psi/projeto/api';
import { useAllTasks } from '@/features/psi/acoes/api';
import { todayISO } from '@/features/psi/acoes/engine';
import { useEntries, usePatternFeedback } from '@/features/psi/diario/api';
import { BEHAVIORS, QUESTIONS, WELCOME } from '@/features/psi/diario/content';
import { detectPatterns } from '@/features/psi/diario/patterns';
import { EntryEditor } from '@/features/psi/diario/EntryEditor';

const selCls = 'h-10 rounded-md border border-input bg-background px-3 text-sm';
const PERIODS = [{ v: '', l: 'Todo o período' }, { v: '7', l: 'Últimos 7 dias' }, { v: '30', l: 'Últimos 30 dias' }, { v: '90', l: 'Últimos 90 dias' }];

export default function DiarioBordo() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const setP = (k: string, v: string) => setParams((prev) => { const n = new URLSearchParams(prev); v ? n.set(k, v) : n.delete(k); return n; }, { replace: true });
  const today = todayISO();
  const editing = params.get('registrar');
  const busca = params.get('q') ?? '', fProj = params.get('projeto') ?? '', fComp = params.get('comportamento') ?? '', fPer = params.get('periodo') ?? '';
  const mes = params.get('mes') ?? today.slice(0, 7);

  const entries = useEntries(user?.id);
  const projects = useProjects(user?.id);
  const tasks = useAllTasks(user?.id);
  const fb = usePatternFeedback(user?.id);
  const all = entries.data ?? [];

  const filtered = useMemo(() => {
    const from = fPer ? todayISO(new Date(Date.now() - Number(fPer) * 864e5)) : '';
    const s = busca.toLowerCase();
    return all.filter((e) => (!fProj || e.project_id === fProj) && (!fComp || e.comportamentos.includes(fComp)) && (!from || e.dia >= from)
      && (!s || Object.values(e.respostas).some((v) => v?.toLowerCase().includes(s))));
  }, [all, busca, fProj, fComp, fPer]);
  const patterns = useMemo(() => detectPatterns(all, tasks.data ?? [], today), [all, tasks.data, today]);

  if (!user) return (
    <div className="psi-card mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-bold">Entre para usar seu Diário de Bordo</h1>
      <Button asChild size="lg" className="psi-gradient-bg mt-6 font-bold text-primary-foreground"><Link to="/auth">Entrar</Link></Button>
    </div>
  );

  if (editing) return <EntryEditor key={editing} userId={user.id} dia={editing} existing={all.find((e) => e.dia === editing)} projects={projects.data ?? []} tasks={tasks.data ?? []} onClose={() => setP('registrar', '')} />;

  const todayEntry = all.find((e) => e.dia === today);
  const [y, mo] = mes.split('-').map(Number);
  const first = new Date(y, mo - 1, 1);
  const daysInMonth = new Date(y, mo, 0).getDate();
  const days = new Set(all.map((e) => e.dia));
  const shift = (n: number) => { const d = new Date(y, mo - 1 + n, 1); setP('mes', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); };
  const projName = (id: string | null) => projects.data?.find((p) => p.id === id)?.nome;

  return (
    <>
      <PsiPageHeader eyebrow="Projeto de Sucesso Integrado" title="Diário de Bordo" description={WELCOME} />

      <section className="psi-card flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xl font-bold">{todayEntry ? 'Você já registrou hoje' : 'Como foi seu dia?'}</p>
          <p className="text-muted-foreground">{todayEntry ? 'Pode completar ou ajustar quando quiser.' : 'Leva 2 minutos no registro rápido.'}</p>
        </div>
        <Button size="lg" onClick={() => setP('registrar', today)} className="psi-gradient-bg h-12 font-bold text-primary-foreground"><NotebookPen className="mr-2 h-5 w-5" />{todayEntry ? 'CONTINUAR MEU REGISTRO' : 'REGISTRAR MEU DIA'}</Button>
      </section>

      {patterns.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">O que seus registros sugerem</h2>
          <p className="mb-4 text-muted-foreground">São hipóteses para você refletir, não conclusões. Só você sabe se fazem sentido.</p>
          <ul className="grid gap-4 md:grid-cols-2">
            {patterns.map((p) => (
              <li key={p.id} className="psi-card">
                <p className="text-lg font-bold">{p.titulo}</p>
                <p className="mt-1 text-muted-foreground">{p.texto}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-primary">Por que sugerimos</p>
                <ul className="mt-1 space-y-0.5 text-sm">{p.evidencias.map((e) => <li key={e}>• {e}</li>)}</ul>
                <div className="mt-4 flex gap-2">
                  {(['faz_sentido', 'nao_concordo'] as const).map((r) => (
                    <Button key={r} size="sm" variant={fb.data[p.id] === r ? 'default' : 'outline'} onClick={() => fb.save.mutate({ pattern_id: p.id, resposta: r })}>{r === 'faz_sentido' ? 'Faz sentido' : 'Não concordo'}</Button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10 grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="psi-card h-fit">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => shift(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <p className="font-bold capitalize">{first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</p>
            <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => shift(1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((w, i) => <span key={i} className="text-muted-foreground">{w}</span>)}
            {Array.from({ length: first.getDay() }, (_, i) => <span key={`e${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const iso = `${mes}-${String(i + 1).padStart(2, '0')}`;
              const has = days.has(iso);
              return <button key={iso} disabled={iso > today} onClick={() => setP('registrar', iso)} aria-label={`${i + 1}${has ? ', com registro' : ''}`}
                className={cn('aspect-square rounded-lg text-sm', has ? 'bg-primary font-bold text-primary-foreground' : 'hover:bg-muted', iso === today && !has && 'border border-primary', iso > today && 'opacity-30')}>{i + 1}</button>;
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Toque em um dia para registrar ou rever.</p>
        </div>

        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Buscar nos registros" placeholder="Buscar nos registros" value={busca} onChange={(e) => setP('q', e.target.value)} className="h-10 pl-9" />
            </div>
            <select aria-label="Filtrar por projeto" value={fProj} onChange={(e) => setP('projeto', e.target.value)} className={selCls}><option value="">Todos os projetos</option>{projects.data?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>
            <select aria-label="Filtrar por comportamento" value={fComp} onChange={(e) => setP('comportamento', e.target.value)} className={selCls}><option value="">Qualquer comportamento</option>{BEHAVIORS.map((b) => <option key={b}>{b}</option>)}</select>
            <select aria-label="Filtrar por período" value={fPer} onChange={(e) => setP('periodo', e.target.value)} className={selCls}>{PERIODS.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}</select>
          </div>
          {entries.isLoading ? <p className="text-muted-foreground">Carregando…</p> : entries.isError ? <p className="text-destructive">Não foi possível carregar seus registros.</p> : filtered.length === 0 ? (
            <p className="psi-card text-center text-muted-foreground">{all.length ? 'Nenhum registro com esses filtros.' : 'Seus registros aparecerão aqui.'}</p>
          ) : (
            <ul className="space-y-3">
              {filtered.map((e) => (
                <li key={e.id}>
                  <button onClick={() => setP('registrar', e.dia)} className="psi-card psi-card-interactive w-full text-left">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-bold capitalize">{new Date(e.dia + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
                      {projName(e.project_id) && <span className="text-xs text-primary">{projName(e.project_id)}</span>}
                    </div>
                    {QUESTIONS.filter((q) => e.respostas[q.id]?.trim()).slice(0, 2).map((q) => (
                      <p key={q.id} className="mt-1 line-clamp-2 text-sm"><span className="text-muted-foreground">{q.texto} </span>{e.respostas[q.id]}</p>
                    ))}
                    {e.comportamentos.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{e.comportamentos.map((b) => <span key={b} className="rounded-full bg-muted px-2 py-0.5 text-[11px]">{b}</span>)}</div>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
