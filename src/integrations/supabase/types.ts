export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      conteudos: {
        Row: {
          category: Database["public"]["Enums"]["content_category"]
          created_at: string
          description: string
          how_it_helped: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["content_category"]
          created_at?: string
          description: string
          how_it_helped?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["content_category"]
          created_at?: string
          description?: string
          how_it_helped?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pci_results: {
        Row: {
          created_at: string
          dominante: string
          id: string
          respostas: NonNullable<Json>
          scores: NonNullable<Json>
          secundario: string
          terciario: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dominante: string
          id?: string
          respostas: NonNullable<Json>
          scores: NonNullable<Json>
          secundario: string
          terciario: string
          user_id: string
        }
        Update: {
          created_at?: string
          dominante?: string
          id?: string
          respostas?: NonNullable<Json>
          scores?: NonNullable<Json>
          secundario?: string
          terciario?: string
          user_id?: string
        }
        Relationships: []
      }
      personality_notes: {
        Row: {
          created_at: string
          id: string
          personality_id: string
          relato: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          personality_id: string
          relato: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          personality_id?: string
          relato?: string
          user_id?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          content: string
          created_at: string
          id: string
          is_anonymous: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          email: string
          id: string
          plan: Database["public"]["Enums"]["user_plan"]
          points: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name: string
          email: string
          id?: string
          plan?: Database["public"]["Enums"]["user_plan"]
          points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          plan?: Database["public"]["Enums"]["user_plan"]
          points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_account_details: {
        Row: {
          company_name: string
          created_at: string
          first_name: string
          last_name: string
          phone_whatsapp: string
          segment: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          first_name: string
          last_name: string
          phone_whatsapp: string
          segment: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          company_name?: string
          created_at?: string
          first_name?: string
          last_name?: string
          phone_whatsapp?: string
          segment?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "psi_account_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      psi_activity_log: {
        Row: {
          created_at: string
          descricao: string
          id: number
          item: string | null
          project_id: string | null
          ref_id: string | null
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          id?: never
          item?: string | null
          project_id?: string | null
          ref_id?: string | null
          tipo: string
          user_id: string
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: never
          item?: string | null
          project_id?: string | null
          ref_id?: string | null
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_ai_logs: {
        Row: {
          created_at: string
          duracao_ms: number | null
          id: string
          modelo: string
          modo: string
          request_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duracao_ms?: number | null
          id?: string
          modelo: string
          modo: string
          request_id?: string | null
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          duracao_ms?: number | null
          id?: string
          modelo?: string
          modo?: string
          request_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_ai_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          modo: string
          participant_id: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          modo: string
          participant_id?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          modo?: string
          participant_id?: string | null
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_checkins: {
        Row: {
          created_at: string
          dificuldades: string | null
          executou: string
          id: string
          produtividade: number | null
          task_id: string
          tempo_usado_min: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dificuldades?: string | null
          executou: string
          id?: string
          produtividade?: number | null
          task_id: string
          tempo_usado_min?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          dificuldades?: string | null
          executou?: string
          id?: string
          produtividade?: number | null
          task_id?: string
          tempo_usado_min?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "psi_checkins_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "psi_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      psi_indicator_records: {
        Row: {
          created_at: string
          data: string
          id: string
          indicator_id: string
          nota: string | null
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: string
          id?: string
          indicator_id: string
          nota?: string | null
          user_id: string
          valor: number
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          indicator_id?: string
          nota?: string | null
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "psi_indicator_records_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "psi_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      psi_indicators: {
        Row: {
          created_at: string
          descricao: string | null
          frequencia: string
          id: string
          mede: string | null
          meta: number
          nome: string
          project_id: string | null
          unidade: string
          updated_at: string
          user_id: string
          valor_inicial: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          frequencia?: string
          id?: string
          mede?: string | null
          meta: number
          nome: string
          project_id?: string | null
          unidade?: string
          updated_at?: string
          user_id: string
          valor_inicial?: number
        }
        Update: {
          created_at?: string
          descricao?: string | null
          frequencia?: string
          id?: string
          mede?: string | null
          meta?: number
          nome?: string
          project_id?: string | null
          unidade?: string
          updated_at?: string
          user_id?: string
          valor_inicial?: number
        }
        Relationships: [
          {
            foreignKeyName: "psi_indicators_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "psi_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      psi_journal_entries: {
        Row: {
          action_id: string | null
          bloqueio: string | null
          competencia: string | null
          comportamentos: string[]
          created_at: string
          dia: string
          id: string
          indicador: string | null
          meta: string | null
          modo: string
          project_id: string | null
          respostas: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_id?: string | null
          bloqueio?: string | null
          competencia?: string | null
          comportamentos?: string[]
          created_at?: string
          dia?: string
          id?: string
          indicador?: string | null
          meta?: string | null
          modo?: string
          project_id?: string | null
          respostas?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          action_id?: string | null
          bloqueio?: string | null
          competencia?: string | null
          comportamentos?: string[]
          created_at?: string
          dia?: string
          id?: string
          indicador?: string | null
          meta?: string | null
          modo?: string
          project_id?: string | null
          respostas?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "psi_journal_entries_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "psi_project_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "psi_journal_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "psi_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      psi_knowledge: {
        Row: {
          aprovado: boolean
          conteudo: string
          created_at: string
          id: string
          tags: string[]
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado?: boolean
          conteudo: string
          created_at?: string
          id?: string
          tags?: string[]
          tipo?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          aprovado?: boolean
          conteudo?: string
          created_at?: string
          id?: string
          tags?: string[]
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      psi_maps: {
        Row: {
          answers: NonNullable<Json>
          completed_at: string | null
          created_at: string
          current_index: number
          feedback: NonNullable<Json>
          id: string
          story: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          completed_at?: string | null
          created_at?: string
          current_index?: number
          feedback?: NonNullable<Json>
          id?: string
          story?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          completed_at?: string | null
          created_at?: string
          current_index?: number
          feedback?: NonNullable<Json>
          id?: string
          story?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_mentor_links: {
        Row: {
          compartilha_diario: boolean
          created_at: string
          id: string
          mentor_id: string
          participant_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          compartilha_diario?: boolean
          created_at?: string
          id?: string
          mentor_id: string
          participant_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          compartilha_diario?: boolean
          created_at?: string
          id?: string
          mentor_id?: string
          participant_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      psi_mentor_notes: {
        Row: {
          created_at: string
          id: string
          mentor_id: string
          participant_id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mentor_id?: string
          participant_id: string
          texto: string
        }
        Update: {
          created_at?: string
          id?: string
          mentor_id?: string
          participant_id?: string
          texto?: string
        }
        Relationships: []
      }
      psi_mentor_sessions: {
        Row: {
          acoes_combinadas: string | null
          bloqueios: string | null
          created_at: string
          data: string
          decisoes: string | null
          id: string
          insights: string | null
          intervencoes: string | null
          mentor_id: string
          objetivo: string | null
          participant_id: string
          prazos: string | null
          proxima_sessao: string | null
          situacao: string | null
          tema: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acoes_combinadas?: string | null
          bloqueios?: string | null
          created_at?: string
          data?: string
          decisoes?: string | null
          id?: string
          insights?: string | null
          intervencoes?: string | null
          mentor_id?: string
          objetivo?: string | null
          participant_id: string
          prazos?: string | null
          proxima_sessao?: string | null
          situacao?: string | null
          tema?: string
          updated_at?: string
        }
        Update: {
          acoes_combinadas?: string | null
          bloqueios?: string | null
          created_at?: string
          data?: string
          decisoes?: string | null
          id?: string
          insights?: string | null
          intervencoes?: string | null
          mentor_id?: string
          objetivo?: string | null
          participant_id?: string
          prazos?: string | null
          proxima_sessao?: string | null
          situacao?: string | null
          tema?: string
          updated_at?: string
        }
        Relationships: []
      }
      psi_pattern_feedback: {
        Row: {
          comentario: string | null
          pattern_id: string
          resposta: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comentario?: string | null
          pattern_id: string
          resposta: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comentario?: string | null
          pattern_id?: string
          resposta?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_project_actions: {
        Row: {
          bloqueio: string | null
          comentario: string | null
          competencia: string | null
          created_at: string
          created_by: string | null
          data_inicio: string | null
          descricao: string | null
          evidencia: string | null
          feita: boolean
          gut_score: number | null
          id: string
          indicador: string | null
          motivo_nao: string | null
          nome: string
          orientacao: string | null
          origem: string
          prazo: string | null
          prioridade: Database["public"]["Enums"]["psi_prioridade"]
          project_id: string
          responsavel: string | null
          resultado: string | null
          resultado_esperado: string | null
          status: string
          status_changed_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bloqueio?: string | null
          comentario?: string | null
          competencia?: string | null
          created_at?: string
          created_by?: string | null
          data_inicio?: string | null
          descricao?: string | null
          evidencia?: string | null
          feita?: boolean
          gut_score?: number | null
          id?: string
          indicador?: string | null
          motivo_nao?: string | null
          nome: string
          orientacao?: string | null
          origem?: string
          prazo?: string | null
          prioridade?: Database["public"]["Enums"]["psi_prioridade"]
          project_id: string
          responsavel?: string | null
          resultado?: string | null
          resultado_esperado?: string | null
          status?: string
          status_changed_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bloqueio?: string | null
          comentario?: string | null
          competencia?: string | null
          created_at?: string
          created_by?: string | null
          data_inicio?: string | null
          descricao?: string | null
          evidencia?: string | null
          feita?: boolean
          gut_score?: number | null
          id?: string
          indicador?: string | null
          motivo_nao?: string | null
          nome?: string
          orientacao?: string | null
          origem?: string
          prazo?: string | null
          prioridade?: Database["public"]["Enums"]["psi_prioridade"]
          project_id?: string
          responsavel?: string | null
          resultado?: string | null
          resultado_esperado?: string | null
          status?: string
          status_changed_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "psi_project_actions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "psi_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      psi_projects: {
        Row: {
          categoria: string | null
          created_at: string
          deadline: string | null
          descricao: string | null
          details: NonNullable<Json>
          id: string
          nome: string
          objetivo: string
          pci_result_id: string | null
          planning: NonNullable<Json>
          prazo_dias: number
          prioridade: Database["public"]["Enums"]["psi_prioridade"]
          status: Database["public"]["Enums"]["psi_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          created_at?: string
          deadline?: string | null
          descricao?: string | null
          details?: NonNullable<Json>
          id?: string
          nome: string
          objetivo: string
          pci_result_id?: string | null
          planning?: NonNullable<Json>
          prazo_dias?: number
          prioridade?: Database["public"]["Enums"]["psi_prioridade"]
          status?: Database["public"]["Enums"]["psi_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          categoria?: string | null
          created_at?: string
          deadline?: string | null
          descricao?: string | null
          details?: NonNullable<Json>
          id?: string
          nome?: string
          objetivo?: string
          pci_result_id?: string | null
          planning?: NonNullable<Json>
          prazo_dias?: number
          prioridade?: Database["public"]["Enums"]["psi_prioridade"]
          status?: Database["public"]["Enums"]["psi_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "psi_projects_pci_result_id_fkey"
            columns: ["pci_result_id"]
            isOneToOne: false
            referencedRelation: "pci_results"
            referencedColumns: ["id"]
          },
        ]
      }
      psi_signal_feedback: {
        Row: {
          explicacao: string | null
          reflexao: string | null
          resposta: string
          signal_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          explicacao?: string | null
          reflexao?: string | null
          resposta: string
          signal_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          explicacao?: string | null
          reflexao?: string | null
          resposta?: string
          signal_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          descricao: string
          dificuldade: Database["public"]["Enums"]["psi_task_dificuldade"]
          id: string
          objetivo: string | null
          ordem: number
          status: Database["public"]["Enums"]["psi_task_status"]
          tempo_estimado_min: number
          titulo: string
          week_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          descricao: string
          dificuldade?: Database["public"]["Enums"]["psi_task_dificuldade"]
          id?: string
          objetivo?: string | null
          ordem: number
          status?: Database["public"]["Enums"]["psi_task_status"]
          tempo_estimado_min?: number
          titulo: string
          week_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          descricao?: string
          dificuldade?: Database["public"]["Enums"]["psi_task_dificuldade"]
          id?: string
          objetivo?: string | null
          ordem?: number
          status?: Database["public"]["Enums"]["psi_task_status"]
          tempo_estimado_min?: number
          titulo?: string
          week_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "psi_tasks_week_id_fkey"
            columns: ["week_id"]
            isOneToOne: false
            referencedRelation: "psi_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      psi_usage_sessions: {
        Row: {
          active_seconds: number
          id: string
          last_seen_at: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_seconds?: number
          id: string
          last_seen_at?: string
          started_at?: string
          user_id: string
        }
        Update: {
          active_seconds?: number
          id?: string
          last_seen_at?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      psi_weeks: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          numero: number
          project_id: string
          status: Database["public"]["Enums"]["psi_week_status"]
          titulo: string
          unlocked_at: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          numero: number
          project_id: string
          status?: Database["public"]["Enums"]["psi_week_status"]
          titulo: string
          unlocked_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          numero?: number
          project_id?: string
          status?: Database["public"]["Enums"]["psi_week_status"]
          titulo?: string
          unlocked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "psi_weeks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "psi_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      stage_challenges: {
        Row: {
          action: string | null
          created_at: string
          description: string
          id: string
          points: number
          position: number
          reflection: string | null
          stage_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          created_at?: string
          description: string
          id?: string
          points?: number
          position: number
          reflection?: string | null
          stage_id: string
          title: string
          updated_at?: string
        }
        Update: {
          action?: string | null
          created_at?: string
          description?: string
          id?: string
          points?: number
          position?: number
          reflection?: string | null
          stage_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stage_challenges_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
      stages: {
        Row: {
          created_at: string
          description: string | null
          id: string
          position: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          position: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          position?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_challenge_progress: {
        Row: {
          available_at: string | null
          challenge_id: string
          completed_at: string | null
          created_at: string
          id: string
          stage_id: string
          unlocked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_at?: string | null
          challenge_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          stage_id: string
          unlocked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          available_at?: string | null
          challenge_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          stage_id?: string
          unlocked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenge_progress_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "stage_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_challenge_progress_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stage_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          stage_id: string
          unlocked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          stage_id: string
          unlocked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          stage_id?: string
          unlocked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_stage_progress_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_daily_report: {
        Args: { _from: string; _to: string; _user?: string }
        Returns: {
          atividades: number
          dia: string
          segundos_uso: number
          tarefas_concluidas: number
          user_id: string
        }[]
      }
      admin_users_report: {
        Args: { _from: string; _to: string }
        Returns: {
          atividades: number
          criado_em: string
          dias_ativos: number
          email: string
          empresa: string
          nome: string
          segundos_uso: number
          tarefas_atrasadas: number
          tarefas_concluidas: number
          tarefas_nao_concluidas: number
          tarefas_pendentes: number
          ultimo_acesso: string
          ultimo_sinal: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mentor_diary_participant_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      mentor_invite: { Args: { _email: string }; Returns: string }
      mentor_participant_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      my_mentor_links: {
        Args: Record<PropertyKey, never>
        Returns: {
          compartilha_diario: boolean
          created_at: string
          id: string
          mentor_name: string
          status: string
        }[]
      }
      psi_log_event: {
        Args: {
          _desc: string
          _item: string
          _project: string
          _ref: string
          _throttle?: string
          _tipo: string
          _user: string
        }
        Returns: undefined
      }
      psi_status_label: { Args: { _s: string }; Returns: string }
      psi_track_heartbeat: { Args: { _session_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "mentor"
      content_category: "book" | "movie" | "meditation" | "music" | "community"
      psi_prioridade: "baixa" | "media" | "alta"
      psi_status: "active" | "completed" | "abandoned"
      psi_task_dificuldade: "facil" | "media" | "dificil"
      psi_task_status: "pending" | "in_progress" | "paused" | "completed"
      psi_week_status: "locked" | "active" | "completed"
      user_plan: "free" | "premium"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user", "mentor"],
      content_category: ["book", "movie", "meditation", "music", "community"],
      psi_prioridade: ["baixa", "media", "alta"],
      psi_status: ["active", "completed", "abandoned"],
      psi_task_dificuldade: ["facil", "media", "dificil"],
      psi_task_status: ["pending", "in_progress", "paused", "completed"],
      psi_week_status: ["locked", "active", "completed"],
      user_plan: ["free", "premium"],
    },
  },
} as const
