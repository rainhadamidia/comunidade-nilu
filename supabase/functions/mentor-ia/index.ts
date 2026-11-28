import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { streamResponse, GatewayError } from 'npm:@lovable.dev/ai-gateway@0.1.15';

// Trocar de modelo = mudar só esta constante.
const MODEL = 'openai/gpt-6-astra';

const Body = z.object({
  modo: z.enum(['participante', 'mentor']),
  participant_id: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1).max(4000),
  context: z.string().max(30000),
});

const BASE = `Você é o Mentor IA do PSI — Projeto de Sucesso Integrado, da Iluminnare. Lema: "Consciência em ação".
Regras obrigatórias:
- Português do Brasil, linguagem simples, acolhedora, objetiva e sem julgamento. Respostas curtas (até ~180 palavras), com no máximo 3 passos práticos.
- Nunca faça diagnóstico clínico nem use rótulos de transtornos. Se houver sinais de sofrimento intenso ou risco, sugira procurar um profissional de saúde.
- Distinga sempre: DADOS (o que está registrado), OBSERVAÇÕES e HIPÓTESES. Hipóteses são possibilidades, nunca fatos. Cite as evidências.
- Não afirme causalidade sem evidência; fale em "relação observada". Não diga que prevê o futuro.
- Nunca altere nem decida objetivos ou metas: sugira e peça aprovação explícita do participante.
- Use apenas os dados do CONTEXTO. Se faltar dado, diga que falta.
- Métodos e protocolos Iluminnare: use SOMENTE os da BASE ILUMINNARE abaixo. Nunca invente protocolos Iluminnare. Quando não houver conteúdo aplicável na base, diga "Recomendação geral:" antes da sugestão.
- Ao falar de métodos (SMART, 5W2H, SWOT, PEST, PDCA, GUT), traduza em perguntas simples.
- Termine, quando fizer sentido, com uma pergunta de reflexão.`;

const ROLE = {
  participante: 'Você conversa com o PARTICIPANTE sobre a jornada dele: dificuldades, comportamentos, bloqueios, projeto, metas, tarefas, indicadores e resultados.',
  mentor: 'Você apoia o MENTOR HUMANO a analisar um participante: preparar sessões, revisar histórico, identificar padrões, sugerir perguntas, intervenções e correções de rota, e comparar evolução entre sessões. Fale com o mentor, de forma profissional e concisa.',
};

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const started = Date.now();
  const url = Deno.env.get('SUPABASE_URL')!;
  const auth = req.headers.get('Authorization') ?? '';
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await userClient.auth.getUser();
  if (!u?.user) return json({ error: 'unauthorized' }, 401);
  const userId = u.user.id;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { modo, message, context } = parsed.data;
  const participantId = modo === 'mentor' ? parsed.data.participant_id ?? null : null;

  if (modo === 'mentor') {
    if (!participantId) return json({ error: 'participant_id obrigatório' }, 400);
    // RLS garante que só vem o vínculo ativo deste mentor.
    const { data: link } = await userClient.from('psi_mentor_links').select('id').eq('mentor_id', userId).eq('participant_id', participantId).eq('status', 'ativo').maybeSingle();
    const { data: role } = await userClient.from('user_roles').select('role').eq('user_id', userId).eq('role', 'mentor').maybeSingle();
    if (!link || !role) return json({ error: 'forbidden' }, 403);
  }

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let hq = admin.from('psi_ai_messages').select('role, content').eq('user_id', userId).eq('modo', modo).order('created_at', { ascending: false }).limit(30);
  hq = participantId ? hq.eq('participant_id', participantId) : hq.is('participant_id', null);
  const [{ data: hist }, { data: kb }] = await Promise.all([
    hq, admin.from('psi_knowledge').select('titulo, tipo, conteudo').eq('aprovado', true).limit(30),
  ]);
  const knowledge = kb?.length ? kb.map((k) => `## ${k.titulo} (${k.tipo})\n${k.conteudo}`).join('\n\n').slice(0, 20000) : '(vazia — ainda não há conteúdo aprovado; use "Recomendação geral:")';

  const { error: insErr } = await admin.from('psi_ai_messages').insert({ user_id: userId, modo, participant_id: participantId, role: 'user', content: message });
  if (insErr) return json({ error: 'save_failed' }, 500);

  const input = [
    ...(hist ?? []).reverse().map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user' as const, content: message },
  ];
  const log = (status: string, request_id?: string) =>
    admin.from('psi_ai_logs').insert({ user_id: userId, modo, modelo: MODEL, status, duracao_ms: Date.now() - started, request_id: request_id ?? null }).then(() => {}, () => {});

  let events;
  try {
    events = await streamResponse({
      model: MODEL,
      instructions: `${BASE}\n\n${ROLE[modo]}\n\n# BASE ILUMINNARE\n${knowledge}\n\n# CONTEXTO (dados autorizados)\n${context}`,
      input,
      reasoning: { effort: 'low' },
    });
  } catch (e) {
    const code = e instanceof GatewayError ? e.code : 'unknown';
    console.error('mentor-ia gateway error', code);
    await log(`erro:${code}`);
    const msg = e instanceof GatewayError && e.httpStatus === 402 ? 'credits' : e instanceof GatewayError && e.httpStatus === 429 ? 'rate_limit' : 'ai_error';
    return json({ error: msg }, e instanceof GatewayError && e.httpStatus ? e.httpStatus : 500);
  }

  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(ctrl) {
      let full = '';
      try {
        for await (const ev of events as AsyncIterable<{ type: string; delta?: string }>) {
          if (ev.type === 'response.output_text.delta' && ev.delta) { full += ev.delta; ctrl.enqueue(enc.encode(ev.delta)); }
        }
        if (full) await admin.from('psi_ai_messages').insert({ user_id: userId, modo, participant_id: participantId, role: 'assistant', content: full });
        await log('ok', events.runId);
      } catch (e) {
        console.error('mentor-ia stream error', e instanceof GatewayError ? e.code : 'unknown');
        await log('erro:stream', events.runId);
        ctrl.enqueue(enc.encode('\n\n[Não consegui terminar a resposta. Tente de novo.]'));
      }
      ctrl.close();
    },
  });
  return new Response(body, { headers: { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' } });
});
