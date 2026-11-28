import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { todayISO } from '../acoes/engine';
import type { Project } from '../projeto/api';
import { lastActivity, participantAlerts, participantStatus, type Alert, type MTask, type PStatus } from './engine';

export interface MentorTask extends MTask {
  user_id: string; descricao: string | null; competencia: string | null; indicador: string | null; prioridade: string;
  data_inicio: string | null; orientacao: string | null; resultado_esperado: string | null; comentario: string | null; evidencia: string | null; origem: string;
}
export interface Session {
  id: string; participant_id: string; data: string; tema: string; objetivo: string | null; situacao: string | null; insights: string | null;
  bloqueios: string | null; decisoes: string | null; intervencoes: string | null; acoes_combinadas: string | null; prazos: string | null; proxima_sessao: string | null;
}
export interface Link { id: string; participant_id: string; status: string; compartilha_diario: boolean }
export interface ParticipantRow {
  id: string; nome: string; email: string; link: Link; projects: Project[]; mainProject: Project | null; tasks: MentorTask[];
  progresso: number; last: string | null; nextSession: string | null; alerts: Alert[]; status: PStatus; sessions: Session[];
}

export function useMyRoles(userId?: string) {
  return useQuery({
    queryKey: ['psi-roles', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', userId!);
      if (error) throw error;
      const roles = (data ?? []).map((r) => r.role as string);
      return { roles, isMentor: roles.includes('mentor') };
    },
  });
}

const TASK_COLS = 'id, user_id, project_id, nome, descricao, status, prazo, data_inicio, prioridade, competencia, indicador, resultado, motivo_nao, bloqueio, comentario, evidencia, orientacao, resultado_esperado, origem, status_changed_at, created_at';

/** Tudo o que o mentor precisa, numa única carga: o RLS só devolve participantes vinculados e autorizados. */
export function useMentorOverview(mentorId?: string) {
  return useQuery({
    queryKey: ['mentor-overview', mentorId], enabled: !!mentorId,
    queryFn: async () => {
      const { data: links, error } = await supabase.from('psi_mentor_links').select('id, participant_id, status, compartilha_diario').eq('mentor_id', mentorId!);
      if (error) throw error;
      const active = (links ?? []).filter((l) => l.status === 'ativo');
      const ids = active.map((l) => l.participant_id);
      const pending = (links ?? []).filter((l) => l.status === 'pendente').length;
      if (!ids.length) return { participants: [] as ParticipantRow[], pending };
      const [prof, proj, acts, maps, jour, recs, sess] = await Promise.all([
        supabase.from('profiles').select('user_id, display_name, email').in('user_id', ids),
        supabase.from('psi_projects').select('id, user_id, nome, objetivo, deadline, status, details, planning, created_at, updated_at').in('user_id', ids).order('created_at', { ascending: false }),
        supabase.from('psi_project_actions').select(TASK_COLS).in('user_id', ids),
        supabase.from('psi_maps').select('user_id, updated_at').in('user_id', ids),
        supabase.from('psi_journal_entries').select('user_id, updated_at').in('user_id', ids),
        supabase.from('psi_indicator_records').select('user_id, created_at').in('user_id', ids),
        supabase.from('psi_mentor_sessions').select('*').eq('mentor_id', mentorId!).in('participant_id', ids).order('data', { ascending: false }),
      ]);
      for (const r of [prof, proj, acts, maps, jour, recs, sess]) if (r.error) throw r.error;
      const today = todayISO();
      const now = new Date().toISOString();
      const participants: ParticipantRow[] = active.map((link) => {
        const uid = link.participant_id;
        const p = prof.data!.find((x) => x.user_id === uid);
        const projects = (proj.data ?? []).filter((x) => x.user_id === uid) as unknown as Project[];
        const mainProject = projects.find((x) => x.status === 'active') ?? projects[0] ?? null;
        const tasks = (acts.data ?? []).filter((x) => x.user_id === uid) as unknown as MentorTask[];
        const mine = mainProject ? tasks.filter((t) => t.project_id === mainProject.id) : [];
        const progresso = mine.length ? Math.round((mine.filter((t) => t.status === 'concluida').length / mine.length) * 100) : 0;
        const sessions = (sess.data ?? []).filter((s) => s.participant_id === uid) as Session[];
        const last = lastActivity([
          ...(maps.data ?? []).filter((m) => m.user_id === uid).map((m) => m.updated_at),
          ...projects.map((x) => (x as unknown as { updated_at: string }).updated_at),
          ...tasks.filter((t) => t.origem !== 'mentor' || t.status !== 'nao_iniciada').map((t) => t.status_changed_at ?? t.created_at),
          ...(jour.data ?? []).filter((j) => j.user_id === uid).map((j) => j.updated_at),
          ...(recs.data ?? []).filter((r) => r.user_id === uid).map((r) => r.created_at),
        ]);
        const nextSession = sessions.map((s) => s.proxima_sessao).filter((d): d is string => !!d && d >= now).sort()[0] ?? null;
        const alerts = participantAlerts({ last, tasks, hasActiveProject: mainProject?.status === 'active' }, today);
        return { id: uid, nome: p?.display_name || p?.email || 'Participante', email: p?.email ?? '', link, projects, mainProject, tasks, progresso, last, nextSession, alerts, status: participantStatus(alerts), sessions };
      });
      return { participants, pending };
    },
  });
}

export function useMentorMap(userId?: string) {
  return useQuery({
    queryKey: ['mentor-map', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_maps').select('answers, story, feedback, completed_at').eq('user_id', userId!).maybeSingle();
      if (error) throw error;
      return data as { answers: Record<string, number | string>; story: Record<string, string>; feedback: Record<string, { status?: string; texto?: string; contexto?: string }>; completed_at: string | null } | null;
    },
  });
}

export function useNotes(participantId?: string) {
  return useQuery({
    queryKey: ['mentor-notes', participantId], enabled: !!participantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('psi_mentor_notes').select('id, texto, created_at').eq('participant_id', participantId!).order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useMentorMutations() {
  const qc = useQueryClient();
  const refresh = () => { qc.invalidateQueries({ queryKey: ['mentor-overview'] }); qc.invalidateQueries({ queryKey: ['mentor-notes'] }); };
  return {
    invite: useMutation({
      mutationFn: async (email: string) => {
        const { data, error } = await supabase.rpc('mentor_invite', { _email: email });
        if (error) throw error;
        return data as string;
      }, onSuccess: refresh,
    }),
    saveSession: useMutation({
      mutationFn: async ({ id, ...s }: Partial<Session> & { participant_id: string }) => {
        const { error } = id ? await supabase.from('psi_mentor_sessions').update(s).eq('id', id) : await supabase.from('psi_mentor_sessions').insert(s);
        if (error) throw error;
      }, onSuccess: refresh,
    }),
    createTask: useMutation({
      mutationFn: async (t: Record<string, unknown>) => {
        const { error } = await supabase.from('psi_project_actions').insert(t as never);
        if (error) throw error;
      }, onSuccess: () => { refresh(); qc.invalidateQueries({ queryKey: ['psi-tasks'] }); },
    }),
    addNote: useMutation({
      mutationFn: async ({ participant_id, texto }: { participant_id: string; texto: string }) => {
        const { error } = await supabase.from('psi_mentor_notes').insert({ participant_id, texto });
        if (error) throw error;
      }, onSuccess: refresh,
    }),
  };
}

/** Lado do participante: convites e autorização do mentor. */
export function useMyMentors(userId?: string) {
  return useQuery({
    queryKey: ['my-mentors', userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_mentor_links');
      if (error) throw error;
      return data ?? [];
    },
  });
}
export function useAnswerMentor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string; status?: string; compartilha_diario?: boolean }) => {
      const { error } = await supabase.from('psi_mentor_links').update(patch).eq('id', id);
      if (error) throw error;
    }, onSuccess: () => qc.invalidateQueries({ queryKey: ['my-mentors'] }),
  });
}
