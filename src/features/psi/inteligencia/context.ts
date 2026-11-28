import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { todayISO } from '../acoes/engine';
import { computeMap } from '../mapa/engine';
import { STORY_PROMPTS } from '../mapa/content';
import { indicatorStats } from '../evolucao/engine';
import { behaviorResultLinks, detectSignals, type SEntry, type STask, type Signal } from './signals';

export interface IntelData { contexto: string; signals: Signal[]; links: string[] }

const cut = (s: unknown, n = 300) => (typeof s === 'string' ? s.slice(0, n) : '');

/**
 * Monta o contexto da IA com os dados que o usuário atual PODE ler (o RLS decide:
 * o participante lê os próprios; o mentor só lê participantes autorizados, e o diário só se compartilhado).
 */
export function useIntelligence(participantId?: string) {
  return useQuery({
    queryKey: ['psi-intel', participantId], enabled: !!participantId, staleTime: 60_000,
    queryFn: async (): Promise<IntelData> => {
      const id = participantId!;
      const [map, proj, acts, jour, inds, recs, sess, fb] = await Promise.all([
        supabase.from('psi_maps').select('answers, story, feedback, updated_at').eq('user_id', id).maybeSingle(),
        supabase.from('psi_projects').select('id, nome, objetivo, deadline, status, details, planning, created_at, updated_at').eq('user_id', id).order('created_at', { ascending: false }),
        supabase.from('psi_project_actions').select('nome, status, prazo, prioridade, competencia, indicador, resultado, motivo_nao, bloqueio, comentario, origem, created_at, status_changed_at, project_id').eq('user_id', id),
        supabase.from('psi_journal_entries').select('dia, comportamentos, respostas, updated_at').eq('user_id', id).order('dia', { ascending: false }).limit(40),
        supabase.from('psi_indicators').select('id, nome, unidade, meta, valor_inicial').eq('user_id', id),
        supabase.from('psi_indicator_records').select('indicator_id, valor, data, created_at').eq('user_id', id),
        supabase.from('psi_mentor_sessions').select('data, tema, insights, bloqueios, decisoes, acoes_combinadas, prazos').eq('participant_id', id).order('data', { ascending: false }).limit(5),
        supabase.from('psi_signal_feedback').select('signal_id, resposta, explicacao, reflexao').eq('user_id', id),
      ]);
      const today = todayISO();
      const tasks = (acts.data ?? []) as unknown as (STask & { project_id: string; prioridade: string; competencia: string | null; indicador: string | null; resultado: string | null; comentario: string | null; origem: string })[];
      const entries = (jour.data ?? []) as unknown as SEntry[];
      const projects = proj.data ?? [];
      const main = projects.find((p) => p.status === 'active') ?? projects[0];
      const mainTasks = main ? tasks.filter((t) => t.project_id === main.id) : [];
      const progresso = mainTasks.length ? Math.round((mainTasks.filter((t) => t.status === 'concluida').length / mainTasks.length) * 100) : 0;
      const last = [map.data?.updated_at, ...projects.map((p) => p.updated_at), ...tasks.map((t) => t.status_changed_at ?? t.created_at), ...(jour.data ?? []).map((j) => j.updated_at), ...(recs.data ?? []).map((r) => r.created_at)]
        .filter(Boolean).sort().pop() ?? null;
      const signals = detectSignals({ tasks, entries, project: main ? { nome: main.nome, deadline: main.deadline, created_at: main.created_at, progresso } : null, lastActivity: last }, today);
      const links = behaviorResultLinks(entries, tasks);

      const L: string[] = [`Data de hoje: ${today}`];
      const m = map.data ? computeMap((map.data.answers ?? {}) as Record<string, number | string>) : null;
      if (m && m.answered) {
        L.push(`## Meu Mapa (${m.answered}/${m.total} respostas)`,
          `Competências (0-100): ${m.competencias.map((c) => `${c.label} ${c.score}`).join('; ')}`,
          `Pontos de atenção/bloqueios (0-100): ${m.bloqueios.map((c) => `${c.label} ${c.score}`).join('; ')}`,
          `SWOT — forças: ${m.swot.forcas.join('; ')} | fraquezas: ${m.swot.fraquezas.join('; ')} | oportunidades: ${m.swot.oportunidades.join('; ')} | ameaças: ${m.swot.ameacas.join('; ')}`,
          `Prioridades GUT: ${m.gut.slice(0, 5).map((g) => `${g.label} (${g.total})`).join('; ')}`,
          `Possíveis pontos cegos: ${m.pontosCegos.join('; ') || 'nenhum'}`);
        const story = (map.data.story ?? {}) as Record<string, string>;
        const st = STORY_PROMPTS.filter((s) => story[s.id]).map((s) => `${s.titulo}: ${cut(story[s.id], 400)}`);
        if (st.length) L.push('## Minha História', ...st);
      } else L.push('## Meu Mapa: ainda não respondido.');
      for (const p of projects.slice(0, 3)) {
        const d = (p.details ?? {}) as Record<string, string>;
        const pl = (p.planning ?? {}) as { marcos?: { titulo: string; data: string; feito: boolean }[]; aprendizados?: { data: string; texto: string }[]; pest?: Record<string, string> };
        L.push(`## Projeto${p.id === main?.id ? ' principal' : ''}: ${p.nome} (${p.status}, prazo ${p.deadline ?? '—'})`,
          `Objetivo: ${cut(p.objetivo)} | Situação atual: ${cut(d.situacao)} | Resultado desejado: ${cut(d.resultado)} | Critério de sucesso: ${cut(d.criterio)} | Motivo: ${cut(d.motivo)} | Recursos: ${cut(d.recursos)} | Dificuldades: ${cut(d.dificuldades)}`,
          `Marcos: ${(pl.marcos ?? []).map((x) => `${x.titulo} ${x.data}${x.feito ? ' ✓' : ''}`).join('; ') || '—'}`,
          `Cenário externo: ${Object.values(pl.pest ?? {}).filter(Boolean).map((x) => cut(x, 150)).join('; ') || '—'}`,
          `Aprendizados dos ciclos: ${(pl.aprendizados ?? []).map((a) => cut(a.texto, 200)).join('; ') || '—'}`);
      }
      if (main) L.push(`Progresso do projeto principal: ${progresso}%`);
      L.push(`## Tarefas (${tasks.length})`, ...tasks.slice(0, 40).map((t) => `- ${t.nome} | ${t.status} | prazo ${t.prazo ?? '—'} | prioridade ${t.prioridade}${t.origem === 'mentor' ? ' | do mentor' : ''}${t.resultado ? ` | resultado: ${cut(t.resultado, 120)}` : ''}${t.motivo_nao ? ` | motivo: ${t.motivo_nao}` : ''}${t.bloqueio ? ` | bloqueio: ${t.bloqueio}` : ''}`));
      if (jour.data) L.push(`## Diário de Bordo (${entries.length} registros recentes)`, ...entries.slice(0, 15).map((e) => `- ${e.dia}: comportamentos ${e.comportamentos.join(', ') || '—'}; ${Object.entries(e.respostas ?? {}).map(([k, v]) => `${k}: ${cut(v, 120)}`).join('; ')}`));
      if (!entries.length) L.push('Diário: sem registros acessíveis.');
      const ri = recs.data ?? [];
      L.push('## Indicadores', ...(inds.data ?? []).map((i) => { const s = indicatorStats(i, ri.filter((r) => r.indicator_id === i.id)); return `- ${i.nome}: atual ${s.atual} ${i.unidade}, meta ${i.meta}, progresso ${s.progresso}%, tendência ${s.tendencia}`; }));
      if (sess.data?.length) L.push('## Sessões com o mentor', ...sess.data.map((s) => `- ${s.data} ${s.tema}: combinado ${cut(s.acoes_combinadas, 200)}; insights ${cut(s.insights, 200)}; bloqueios ${cut(s.bloqueios, 150)}`));
      const fbm = new Map((fb.data ?? []).map((f) => [f.signal_id, f]));
      L.push('## Sinais detectados por regras (hipóteses, não fatos)', ...signals.map((s) => `- ${s.padrao}. Evidências: ${s.evidencias.join(' ')}${fbm.get(s.id) ? ` | resposta do participante: ${fbm.get(s.id)!.resposta}${fbm.get(s.id)!.explicacao ? ` — ${cut(fbm.get(s.id)!.explicacao, 200)}` : ''}` : ''}`));
      if (links.length) L.push('## Relações observadas (não causais)', ...links);
      return { contexto: L.join('\n').slice(0, 28000), signals, links };
    },
  });
}
