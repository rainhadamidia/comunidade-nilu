/**
 * Análise preditiva comportamental por regras: cruza tarefas, diário e projeto e devolve SINAIS (hipóteses com evidências).
 * Nunca é diagnóstico nem previsão. A IA usa estes sinais como contexto; o formato Signal é o contrato.
 */
export interface STask { nome: string; status: string; prazo: string | null; created_at: string; status_changed_at: string | null; motivo_nao: string | null; bloqueio: string | null }
export interface SEntry { dia: string; comportamentos: string[]; respostas: Record<string, string> }
export interface SProject { nome: string; deadline: string | null; created_at: string; progresso: number }
export interface Signal { id: string; padrao: string; evidencias: string[]; hipotese: string; pergunta: string; ajuste: string; proximoPasso: string }

const DAY = 864e5;
const ago = (iso: string, today: string) => (Date.parse(today) - Date.parse(iso.slice(0, 10))) / DAY;
const within = (iso: string | null, today: string, days: number) => !!iso && ago(iso, today) <= days;
const marked = (es: SEntry[], b: string) => es.filter((e) => e.comportamentos.includes(b));

export function detectSignals(d: { tasks: STask[]; entries: SEntry[]; project: SProject | null; lastActivity: string | null }, today: string): Signal[] {
  const out: Signal[] = [];
  const add = (s: Signal) => { if (s.evidencias.length) out.push(s); };
  const t14 = d.tasks.filter((t) => within(t.created_at, today, 14));
  const done14 = d.tasks.filter((t) => t.status === 'concluida' && within(t.status_changed_at, today, 14));
  const open = d.tasks.filter((t) => t.status === 'nao_iniciada' || t.status === 'em_andamento');
  const late = open.filter((t) => t.prazo && t.prazo < today);
  const notDone = d.tasks.filter((t) => t.status === 'nao_realizada' && within(t.status_changed_at, today, 30));
  const e30 = d.entries.filter((e) => within(e.dia, today, 30));

  if (t14.length >= 6 && done14.length <= t14.length / 3)
    add({ id: 'baixa_execucao', padrao: 'Possível dificuldade de execução', evidencias: [`${t14.length} ações planejadas e ${done14.length} concluídas nas últimas duas semanas.`],
      hipotese: 'O planejamento pode estar maior do que sua capacidade de execução atual, ou existem obstáculos ainda não identificados.',
      pergunta: 'O que mais dificultou colocar essas ações em prática?', ajuste: 'Reduzir as ações da próxima semana para 3 prioridades.', proximoPasso: 'Escolher a primeira ação e executá-la em até 20 minutos.' });

  const plan = [...marked(e30, 'Planejador'), ...marked(e30, 'Perfeccionista')];
  if (plan.length >= 3 && done14.length < 2)
    add({ id: 'planejamento_excessivo', padrao: 'Possível excesso de planejamento', evidencias: [`${plan.length} dias marcados como planejador ou perfeccionista no último mês.`, `${done14.length} ações concluídas em duas semanas.`],
      hipotese: 'Talvez a preparação esteja ocupando o espaço da ação.', pergunta: 'O que precisaria estar “pronto” para você começar?', ajuste: 'Definir um limite de tempo para planejar cada ação.', proximoPasso: 'Fazer a próxima ação na versão mais simples possível.' });

  const unstarted = late.filter((t) => t.status === 'nao_iniciada');
  const procr = marked(e30, 'Procrastinador');
  if (unstarted.length >= 2 || procr.length >= 3)
    add({ id: 'dificuldade_iniciar', padrao: 'Possível dificuldade de começar', evidencias: [
      ...(unstarted.length ? [`${unstarted.length} ações passaram do prazo sem serem iniciadas.`] : []), ...(procr.length ? [`${procr.length} dias marcados como “Procrastinador”.`] : [])],
      hipotese: 'O primeiro passo pode estar grande ou pouco claro.', pergunta: 'Qual é a parte mais desconfortável de começar?', ajuste: 'Quebrar a ação em um primeiro passo de 10 minutos.', proximoPasso: 'Marcar um horário hoje para esse primeiro passo.' });

  const partial = d.tasks.filter((t) => t.status === 'parcial' && within(t.status_changed_at, today, 30));
  if (partial.length >= 3)
    add({ id: 'dificuldade_concluir', padrao: 'Possível dificuldade de concluir', evidencias: [`${partial.length} ações ficaram parcialmente concluídas no último mês.`],
      hipotese: 'As ações podem estar grandes demais, ou o critério de “pronto” não está definido.', pergunta: 'O que faltou para considerar essas ações concluídas?', ajuste: 'Escrever o que significa “pronto” antes de começar.', proximoPasso: 'Concluir a ação parcial mais próxima do fim.' });

  if (notDone.length >= 3)
    add({ id: 'procrastinacao', padrao: 'Ações que não acontecem', evidencias: notDone.slice(0, 4).map((t) => `“${t.nome}” não foi realizada${t.motivo_nao ? ` (${t.motivo_nao.toLowerCase()})` : ''}.`),
      hipotese: 'Pode haver adiamento recorrente ou ações que não cabem na sua rotina atual.', pergunta: 'Essas ações ainda fazem sentido para o seu objetivo?', ajuste: 'Rever ou remover as ações que deixaram de fazer sentido.', proximoPasso: 'Escolher uma delas e decidir: fazer, adiar com data ou cancelar.' });

  const outra = d.tasks.filter((t) => t.motivo_nao === 'Surgiu outra prioridade' && within(t.status_changed_at, today, 30));
  const disp = marked(e30, 'Disperso');
  if (outra.length >= 2 || disp.length >= 3)
    add({ id: 'dispersao', padrao: 'Possível dispersão', evidencias: [...(outra.length ? [`${outra.length} ações não feitas porque surgiu outra prioridade.`] : []), ...(disp.length ? [`${disp.length} dias marcados como “Disperso”.`] : [])],
      hipotese: 'Novas demandas podem estar tirando o foco do plano.', pergunta: 'O que costuma interromper seu foco?', ajuste: 'Reservar um bloco protegido por dia para o projeto.', proximoPasso: 'Definir o horário desse bloco amanhã.' });

  const centr = marked(e30, 'Centralizador');
  if (centr.length >= 3) add({ id: 'centralizacao', padrao: 'Possível centralização', evidencias: [`${centr.length} dias marcados como “Centralizador”.`],
    hipotese: 'Talvez tarefas que outras pessoas poderiam fazer estejam com você.', pergunta: 'Qual tarefa você poderia entregar a alguém nesta semana?', ajuste: 'Delegar uma tarefa por semana.', proximoPasso: 'Listar 3 tarefas que só você precisa fazer.' });

  const evit = marked(e30, 'Evitador');
  if (evit.length >= 3) add({ id: 'evitacao', padrao: 'Possível evitação', evidencias: [`${evit.length} dias marcados como “Evitador”.`],
    hipotese: 'Pode haver situações desconfortáveis sendo adiadas.', pergunta: 'Que conversa ou tarefa você tem evitado?', ajuste: 'Encarar a situação em uma versão pequena e segura.', proximoPasso: 'Escrever o primeiro passo para lidar com ela.' });

  const perf = marked(e30, 'Perfeccionista');
  if (perf.length >= 3) add({ id: 'perfeccionismo', padrao: 'Possível perfeccionismo', evidencias: [`${perf.length} dias marcados como “Perfeccionista”.`],
    hipotese: 'A busca pelo ideal pode estar atrasando entregas.', pergunta: 'O que seria “bom o suficiente” para a próxima entrega?', ajuste: 'Entregar uma primeira versão e melhorar depois.', proximoPasso: 'Definir o mínimo aceitável da próxima ação.' });

  const sorted = [...d.entries].sort((a, b) => a.dia.localeCompare(b.dia));
  const gaps = sorted.slice(1).filter((e, i) => ago(sorted[i].dia, e.dia) > 4).length;
  if (sorted.length >= 4 && gaps >= 2) add({ id: 'inconsistencia', padrao: 'Ritmo irregular', evidencias: [`${gaps} pausas de mais de 4 dias entre registros do diário.`],
    hipotese: 'A rotina pode estar alternando entre períodos intensos e pausas.', pergunta: 'O que acontece nos períodos em que você para?', ajuste: 'Manter um registro rápido mesmo nos dias corridos.', proximoPasso: 'Fazer o registro rápido de hoje.' });

  if (d.lastActivity && ago(d.lastActivity, today) >= 7) add({ id: 'queda_atividade', padrao: 'Queda de atividade', evidencias: [`Nenhuma atividade registrada há ${Math.floor(ago(d.lastActivity, today))} dias.`],
    hipotese: 'Algo pode ter mudado na rotina ou na motivação.', pergunta: 'O que mudou nos últimos dias?', ajuste: 'Retomar com uma única ação simples.', proximoPasso: 'Abrir Minhas Ações e escolher a menor ação aberta.' });

  const blocks = new Map<string, number>();
  d.tasks.filter((t) => within(t.status_changed_at ?? t.created_at, today, 45)).forEach((t) => [t.bloqueio, t.status === 'bloqueada' ? t.motivo_nao : null].forEach((b) => b && blocks.set(b, (blocks.get(b) ?? 0) + 1)));
  const rec = [...blocks].filter(([, n]) => n >= 2);
  if (rec.length) add({ id: 'bloqueio_recorrente', padrao: 'Bloqueio recorrente', evidencias: rec.map(([b, n]) => `“${b}” apareceu ${n} vezes.`),
    hipotese: 'O mesmo obstáculo parece voltar e talvez precise de atenção direta.', pergunta: 'O que esse obstáculo tem em comum nas diferentes ações?', ajuste: 'Criar uma ação específica para enfrentar o obstáculo.', proximoPasso: 'Conversar com seu mentor sobre ele.' });

  if (d.project) {
    const moved = d.tasks.map((t) => t.status_changed_at ?? t.created_at).sort().pop();
    if (!moved || ago(moved, today) > 14) add({ id: 'estagnacao', padrao: 'Projeto parado', evidencias: [moved ? `Nenhuma ação mudou de situação há ${Math.floor(ago(moved, today))} dias.` : 'O projeto ainda não tem ações.'],
      hipotese: 'O projeto pode ter perdido prioridade ou estar sem um próximo passo claro.', pergunta: 'Este projeto ainda é prioridade para você?', ajuste: 'Definir uma próxima ação concreta.', proximoPasso: 'Criar uma ação para esta semana.' });
    if (d.project.deadline) {
      const total = Math.max(1, (Date.parse(d.project.deadline) - Date.parse(d.project.created_at.slice(0, 10))) / DAY);
      const elapsed = Math.min(100, Math.round((ago(d.project.created_at, today) / total) * 100));
      if (elapsed >= 50 && d.project.progresso < elapsed - 30) add({ id: 'meta_incompativel', padrao: 'Meta possivelmente incompatível com o prazo', evidencias: [`${elapsed}% do prazo já passou e o progresso está em ${d.project.progresso}%.`],
        hipotese: 'O ritmo atual pode não ser suficiente para o prazo definido.', pergunta: 'O prazo e a meta ainda são realistas?', ajuste: 'Rever o prazo ou o tamanho da meta — só você decide.', proximoPasso: 'Conversar com seu mentor antes de mudar a meta.' });
    }
    const aband = d.tasks.filter((t) => t.motivo_nao === 'Não era mais relevante').length;
    if (aband >= 3) add({ id: 'abandono', padrao: 'Possível sinal de abandono', evidencias: [`${aband} ações deixaram de ser relevantes.`],
      hipotese: 'O plano pode ter mudado sem ser atualizado.', pergunta: 'O objetivo ainda é o mesmo?', ajuste: 'Revisar o plano de ação do projeto.', proximoPasso: 'Abrir Meu Projeto e revisar as ações.' });
  }
  return out;
}

/** Relação entre comportamento e resultado: só associação, nunca causalidade. */
export function behaviorResultLinks(entries: SEntry[], tasks: STask[]): string[] {
  const doneDays = new Set(tasks.filter((t) => t.status === 'concluida' && t.status_changed_at).map((t) => t.status_changed_at!.slice(0, 10)));
  if (entries.length < 6 || doneDays.size < 3) return [];
  const behaviors = [...new Set(entries.flatMap((e) => e.comportamentos))];
  const out: string[] = [];
  for (const b of behaviors) {
    const withB = entries.filter((e) => e.comportamentos.includes(b));
    const without = entries.filter((e) => !e.comportamentos.includes(b));
    if (withB.length < 3 || without.length < 3) continue;
    const rate = (xs: SEntry[]) => xs.filter((e) => doneDays.has(e.dia)).length / xs.length;
    const a = rate(withB), c = rate(without);
    if (Math.abs(a - c) >= 0.3)
      out.push(`Nos registros analisados, você concluiu ações em ${Math.round(a * 100)}% dos dias marcados como “${b}” e em ${Math.round(c * 100)}% dos outros dias. Você reconhece essa relação?`);
  }
  return out;
}
