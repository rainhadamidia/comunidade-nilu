/** Cruzamento de registros e ações → hipóteses de padrão, sempre com evidências. Regras fixas, sem IA. */
export interface EntryLike { dia: string; comportamentos: string[]; respostas: Record<string, string> }
export interface TaskLike { nome: string; status: string; prazo: string | null; motivo_nao: string | null }
export interface Pattern { id: string; titulo: string; texto: string; evidencias: string[] }

const fmt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
const daysWith = (es: EntryLike[], b: string) => es.filter((e) => e.comportamentos.includes(b));
const mentions = (es: EntryLike[], campo: string, re: RegExp) => es.filter((e) => re.test((e.respostas[campo] ?? '').toLowerCase()));

export function detectPatterns(entries: EntryLike[], tasks: TaskLike[], today: string): Pattern[] {
  const out: Pattern[] = [];
  const add = (id: string, titulo: string, texto: string, evidencias: string[]) => out.push({ id, titulo, texto, evidencias });
  const byBehavior = (b: string, id: string, titulo: string, texto: string) => {
    const d = daysWith(entries, b);
    if (d.length >= 2) add(id, titulo, texto, d.slice(0, 4).map((e) => `${fmt(e.dia)}: você marcou “${b}”`));
  };
  const done = tasks.filter((t) => t.status === 'concluida').length;
  const notDone = tasks.filter((t) => t.status === 'nao_realizada');
  const lateUnstarted = tasks.filter((t) => t.status === 'nao_iniciada' && t.prazo && t.prazo < today);

  const plan = [...daysWith(entries, 'Planejador'), ...daysWith(entries, 'Perfeccionista')];
  if (plan.length >= 2 && done < plan.length)
    add('planejamento_excessivo', 'Planejar mais do que executar', 'Talvez você esteja investindo mais tempo preparando do que fazendo.', [`${plan.length} dias marcados como planejador ou perfeccionista`, `${done} ações concluídas`]);
  if (notDone.length >= 2)
    add('dificuldade_executar', 'Dificuldade de executar', 'Algumas ações planejadas não aconteceram. Pode valer deixá-las menores.', notDone.slice(0, 4).map((t) => `“${t.nome}” não foi realizada${t.motivo_nao ? ` (${t.motivo_nao.toLowerCase()})` : ''}`));
  const procr = daysWith(entries, 'Procrastinador');
  if (lateUnstarted.length >= 2 || procr.length >= 2)
    add('dificuldade_iniciar', 'Dificuldade de começar', 'O mais difícil parece ser dar o primeiro passo.', [...lateUnstarted.slice(0, 3).map((t) => `“${t.nome}” passou do prazo sem começar`), ...procr.slice(0, 2).map((e) => `${fmt(e.dia)}: você marcou “Procrastinador”`)]);
  const irrelevant = tasks.filter((t) => t.motivo_nao === 'Não era mais relevante' || t.status === 'parcial');
  if (irrelevant.length >= 2)
    add('abandono', 'Deixar ações pela metade', 'Algumas ações foram deixadas no caminho. Vale ver se o plano ainda faz sentido.', irrelevant.slice(0, 4).map((t) => `“${t.nome}”: ${t.status === 'parcial' ? 'feita em parte' : 'deixou de ser relevante'}`));
  const sorted = [...entries].sort((a, b) => a.dia.localeCompare(b.dia));
  const gaps: string[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const g = (new Date(sorted[i].dia).getTime() - new Date(sorted[i - 1].dia).getTime()) / 864e5;
    if (g > 4) gaps.push(`${Math.round(g)} dias sem registro antes de ${fmt(sorted[i].dia)}`);
  }
  if (sorted.length >= 3 && gaps.length >= 1)
    add('inconsistencia', 'Ritmo irregular', 'Há períodos de pausa entre os registros. Constância costuma trazer mais clareza.', gaps.slice(0, 3));
  byBehavior('Centralizador', 'centralizacao', 'Fazer tudo sozinho', 'Talvez algumas tarefas pudessem ser divididas com outras pessoas.');
  byBehavior('Evitador', 'evitacao', 'Adiar o que incomoda', 'Pode haver situações que você prefere evitar. Vale olhar para elas com calma.');
  const outraPrio = tasks.filter((t) => t.motivo_nao === 'Surgiu outra prioridade');
  const disp = daysWith(entries, 'Disperso');
  if (disp.length >= 2 || outraPrio.length >= 2)
    add('dispersao', 'Atenção dividida', 'Novas demandas parecem tirar seu foco do plano.', [...disp.slice(0, 3).map((e) => `${fmt(e.dia)}: você marcou “Disperso”`), ...outraPrio.slice(0, 2).map((t) => `“${t.nome}”: surgiu outra prioridade`)]);
  const clara = mentions(entries, 'ajudou', /clar|sabia o que|objetiv/);
  if (clara.length >= 2) add('avanco_clareza', 'Você avança quando tem clareza', 'Nos dias em que sabia exatamente o que fazer, você foi mais longe.', clara.slice(0, 4).map((e) => `${fmt(e.dia)}: “${e.respostas.ajudou}”`));
  const prazo = mentions(entries, 'ajudou', /prazo|data|deadline|horário/);
  if (prazo.length >= 2) add('avanco_prazo', 'Você avança quando tem prazo', 'Ter uma data parece ajudar você a agir.', prazo.slice(0, 4).map((e) => `${fmt(e.dia)}: “${e.respostas.ajudou}”`));
  return out;
}
