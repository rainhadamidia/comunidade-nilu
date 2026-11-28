import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message';
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from '@/components/ai-elements/prompt-input';
import { Shimmer } from '@/components/ai-elements/shimmer';
import { useAuth } from '@/contexts/AuthContext';
import { PsiLogo } from '../components/PsiLogo';
import { sendToMentorIA, useChatHistory, useClearChat, type ChatMsg, type Modo } from './chat';
import { useIntelligence } from './context';

const SUGESTOES: Record<Modo, string[]> = {
  participante: ['O que está me travando no projeto?', 'Minha meta está clara?', 'Me ajude a priorizar esta semana', 'Como interpretar meus indicadores?'],
  mentor: ['Prepare a próxima sessão', 'Que padrões você vê?', 'Sugira 3 perguntas para a sessão', 'Compare a evolução entre as sessões'],
};

/** Conversa contínua com o Mentor IA (uma por participante; para o mentor, uma por participante acompanhado). */
export function MentorIAChat({ modo, participantId }: { modo: Modo; participantId?: string }) {
  const { user } = useAuth();
  const pid = modo === 'mentor' ? participantId ?? null : null;
  const subject = modo === 'mentor' ? participantId : user?.id;
  const qc = useQueryClient();
  const hist = useChatHistory(user?.id, modo, pid);
  const intel = useIntelligence(subject);
  const clear = useClearChat(user?.id, modo, pid);
  const [pending, setPending] = useState<ChatMsg[]>([]);
  const [status, setStatus] = useState<'ready' | 'submitted' | 'streaming'>('ready');
  const [text, setText] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (status === 'ready') area.current?.focus(); }, [status]);

  const send = async (msg: string) => {
    const m = msg.trim();
    if (!m || status !== 'ready' || !intel.data) return;
    setText(''); setStatus('submitted');
    setPending([{ id: 'u', role: 'user', content: m }]);
    let acc = '';
    try {
      await sendToMentorIA({ modo, participant_id: pid, message: m, context: intel.data.contexto }, (d) => {
        acc += d; setStatus('streaming'); setPending([{ id: 'u', role: 'user', content: m }, { id: 'a', role: 'assistant', content: acc }]);
      });
      await qc.invalidateQueries({ queryKey: ['psi-ai-chat', user?.id, modo, pid] });
    } catch (e) {
      toast.error((e as Error).message); setText(m);
      await qc.invalidateQueries({ queryKey: ['psi-ai-chat', user?.id, modo, pid] });
    }
    setPending([]); setStatus('ready');
  };

  const msgs = [...(hist.data ?? []), ...pending];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent>
          {!msgs.length ? (
            <ConversationEmptyState>
              <PsiLogo />
              <p className="mt-4 text-lg font-semibold">{modo === 'mentor' ? 'Seu apoio para analisar este participante' : 'Converse sobre sua jornada'}</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">Uso os dados autorizados da plataforma. Trago hipóteses, nunca diagnósticos, e não mudo metas sem sua aprovação.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {SUGESTOES[modo].map((s) => <button key={s} type="button" disabled={!intel.data} onClick={() => send(s)} className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary hover:text-primary disabled:opacity-50">{s}</button>)}
              </div>
            </ConversationEmptyState>
          ) : msgs.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent className="text-base group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                {m.role === 'assistant' ? <MessageResponse>{m.content}</MessageResponse> : <p className="whitespace-pre-wrap">{m.content}</p>}
              </MessageContent>
            </Message>
          ))}
          {status === 'submitted' && <Shimmer className="text-sm">Pensando com base nos seus registros…</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="border-t border-border pt-3">
        <PromptInput onSubmit={(p) => send(p.text ?? text)}>
          <PromptInputTextarea ref={area} value={text} onChange={(e) => setText(e.target.value)} placeholder={intel.isLoading ? 'Carregando seus dados…' : 'Escreva sua mensagem'} />
          <PromptInputFooter className="justify-between">
            <button type="button" onClick={() => clear.mutate()} disabled={!hist.data?.length || status !== 'ready'} className="inline-flex items-center gap-1 px-2 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"><RotateCcw className="h-3 w-3" />Recomeçar conversa</button>
            <PromptInputSubmit status={status} disabled={!text.trim() || !intel.data || status !== 'ready'} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
