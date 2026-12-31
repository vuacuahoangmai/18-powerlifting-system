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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      coach_internal_notes: {
        Row: {
          author_id: string
          created_at: string
          hunter_id: string
          id: string
          note: string
          program_week_id: string | null
          zalo_form_check_reminded: boolean
          zalo_reminded_at: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          hunter_id: string
          id?: string
          note?: string
          program_week_id?: string | null
          zalo_form_check_reminded?: boolean
          zalo_reminded_at?: string | null
        }
        Update: {
          author_id?: string
          created_at?: string
          hunter_id?: string
          id?: string
          note?: string
          program_week_id?: string | null
          zalo_form_check_reminded?: boolean
          zalo_reminded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coach_internal_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_internal_notes_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_internal_notes_program_week_id_fkey"
            columns: ["program_week_id"]
            isOneToOne: false
            referencedRelation: "program_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_quest_logs: {
        Row: {
          completed_at: string
          daily_quest_id: string
          hunter_id: string
          id: string
          is_completed: boolean
          quest_date: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          daily_quest_id: string
          hunter_id: string
          id?: string
          is_completed?: boolean
          quest_date?: string
        }
        Update: {
          completed_at?: string
          daily_quest_id?: string
          hunter_id?: string
          id?: string
          is_completed?: boolean
          quest_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quest_logs_daily_quest_id_fkey"
            columns: ["daily_quest_id"]
            isOneToOne: false
            referencedRelation: "daily_quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_quest_logs_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_quests: {
        Row: {
          created_at: string
          description: string | null
          hunter_id: string | null
          id: string
          is_active: boolean
          sort_order: number
          target_label: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          hunter_id?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          target_label?: string | null
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          hunter_id?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          target_label?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quests_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_logs: {
        Row: {
          actual_reps: number
          actual_rir_rpe: number | null
          actual_weight: number
          created_at: string
          e1rm: number | null
          hunter_id: string
          id: string
          is_pr: boolean
          set_number: number
          workout_exercise_id: string
        }
        ComputedFields: never
        Insert: {
          actual_reps: number
          actual_rir_rpe?: number | null
          actual_weight: number
          created_at?: string
          e1rm?: number | null
          hunter_id: string
          id?: string
          is_pr?: boolean
          set_number: number
          workout_exercise_id: string
        }
        Update: {
          actual_reps?: number
          actual_rir_rpe?: number | null
          actual_weight?: number
          created_at?: string
          e1rm?: number | null
          hunter_id?: string
          id?: string
          is_pr?: boolean
          set_number?: number
          workout_exercise_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_logs_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_logs_workout_exercise_id_fkey"
            columns: ["workout_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      hunter_titles: {
        Row: {
          hunter_id: string
          id: string
          title_id: string
          unlocked_at: string
        }
        ComputedFields: never
        Insert: {
          hunter_id: string
          id?: string
          title_id: string
          unlocked_at?: string
        }
        Update: {
          hunter_id?: string
          id?: string
          title_id?: string
          unlocked_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunter_titles_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hunter_titles_title_id_fkey"
            columns: ["title_id"]
            isOneToOne: false
            referencedRelation: "titles"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_submissions: {
        Row: {
          age: number | null
          bench_1rm_kg: number | null
          bodyweight_kg: number
          coach_decision_note: string | null
          created_at: string
          deadlift_1rm_kg: number | null
          desired_class: string
          email: string
          experience_level: string | null
          fitness_test_pr: string | null
          focus_measurement_cm: number | null
          focus_measurement_label: string | null
          full_name: string
          gender: string | null
          goals_note: string | null
          height_cm: number | null
          hunter_alias: string | null
          hunter_id: string
          id: string
          injury_history: string | null
          phone_zalo: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          squat_1rm_kg: number | null
          status: string
          training_days_per_week: number
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          bench_1rm_kg?: number | null
          bodyweight_kg: number
          coach_decision_note?: string | null
          created_at?: string
          deadlift_1rm_kg?: number | null
          desired_class: string
          email: string
          experience_level?: string | null
          fitness_test_pr?: string | null
          focus_measurement_cm?: number | null
          focus_measurement_label?: string | null
          full_name: string
          gender?: string | null
          goals_note?: string | null
          height_cm?: number | null
          hunter_alias?: string | null
          hunter_id: string
          id?: string
          injury_history?: string | null
          phone_zalo?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          squat_1rm_kg?: number | null
          status?: string
          training_days_per_week?: number
        }
        Update: {
          age?: number | null
          bench_1rm_kg?: number | null
          bodyweight_kg?: number
          coach_decision_note?: string | null
          created_at?: string
          deadlift_1rm_kg?: number | null
          desired_class?: string
          email?: string
          experience_level?: string | null
          fitness_test_pr?: string | null
          focus_measurement_cm?: number | null
          focus_measurement_label?: string | null
          full_name?: string
          gender?: string | null
          goals_note?: string | null
          height_cm?: number | null
          hunter_alias?: string | null
          hunter_id?: string
          id?: string
          injury_history?: string | null
          phone_zalo?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          squat_1rm_kg?: number | null
          status?: string
          training_days_per_week?: number
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_submissions_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active_title: string | null
          avatar_url: string | null
          class_type: string | null
          created_at: string
          current_level: number
          current_rank: string
          current_xp: number
          discipline_rate: number
          fitness_test_pr: string | null
          focus_measurement_cm: number | null
          focus_measurement_label: string
          full_name: string
          hunter_alias: string | null
          id: string
          is_in_penalty_zone: boolean
          is_leaderboard_public: boolean
          last_streak_date: string | null
          onboarding_status: string
          penalty_reason: string | null
          role: string
          rpg_mode: boolean
          season_xp: number
          starting_bodyweight_kg: number | null
          streak_days: number
          streak_weeks: number
          theme_preference: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_title?: string | null
          avatar_url?: string | null
          class_type?: string | null
          created_at?: string
          current_level?: number
          current_rank?: string
          current_xp?: number
          discipline_rate?: number
          fitness_test_pr?: string | null
          focus_measurement_cm?: number | null
          focus_measurement_label?: string
          full_name?: string
          hunter_alias?: string | null
          id: string
          is_in_penalty_zone?: boolean
          is_leaderboard_public?: boolean
          last_streak_date?: string | null
          onboarding_status?: string
          penalty_reason?: string | null
          role?: string
          rpg_mode?: boolean
          season_xp?: number
          starting_bodyweight_kg?: number | null
          streak_days?: number
          streak_weeks?: number
          theme_preference?: string
          updated_at?: string
        }
        Update: {
          active_title?: string | null
          avatar_url?: string | null
          class_type?: string | null
          created_at?: string
          current_level?: number
          current_rank?: string
          current_xp?: number
          discipline_rate?: number
          fitness_test_pr?: string | null
          focus_measurement_cm?: number | null
          focus_measurement_label?: string
          full_name?: string
          hunter_alias?: string | null
          id?: string
          is_in_penalty_zone?: boolean
          is_leaderboard_public?: boolean
          last_streak_date?: string | null
          onboarding_status?: string
          penalty_reason?: string | null
          role?: string
          rpg_mode?: boolean
          season_xp?: number
          starting_bodyweight_kg?: number | null
          streak_days?: number
          streak_weeks?: number
          theme_preference?: string
          updated_at?: string
        }
        Relationships: []
      }
      program_cycles: {
        Row: {
          class_type: string
          created_at: string
          created_by: string | null
          hunter_id: string
          id: string
          macro_structure_json: NonNullable<Json>
          start_date: string
          status: string
        }
        ComputedFields: never
        Insert: {
          class_type: string
          created_at?: string
          created_by?: string | null
          hunter_id: string
          id?: string
          macro_structure_json: NonNullable<Json>
          start_date?: string
          status?: string
        }
        Update: {
          class_type?: string
          created_at?: string
          created_by?: string | null
          hunter_id?: string
          id?: string
          macro_structure_json?: NonNullable<Json>
          start_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_cycles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_cycles_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      program_templates: {
        Row: {
          class_type: string
          created_at: string
          created_by: string | null
          days_per_week: number
          description: string | null
          id: string
          phase_name: string
          template_days_json: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_type: string
          created_at?: string
          created_by?: string | null
          days_per_week?: number
          description?: string | null
          id?: string
          phase_name: string
          template_days_json?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          class_type?: string
          created_at?: string
          created_by?: string | null
          days_per_week?: number
          description?: string | null
          id?: string
          phase_name?: string
          template_days_json?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      program_weeks: {
        Row: {
          coach_note: string | null
          completed_at: string | null
          created_at: string
          cycle_id: string
          id: string
          phase_name: string
          published_at: string | null
          status: string
          system_suggestion_json: Json | null
          week_number: number
        }
        ComputedFields: never
        Insert: {
          coach_note?: string | null
          completed_at?: string | null
          created_at?: string
          cycle_id: string
          id?: string
          phase_name: string
          published_at?: string | null
          status?: string
          system_suggestion_json?: Json | null
          week_number: number
        }
        Update: {
          coach_note?: string | null
          completed_at?: string | null
          created_at?: string
          cycle_id?: string
          id?: string
          phase_name?: string
          published_at?: string | null
          status?: string
          system_suggestion_json?: Json | null
          week_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "program_weeks_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "program_cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      progress_photos: {
        Row: {
          back_path: string | null
          cycle_id: string
          front_path: string | null
          hunter_id: string
          id: string
          side_path: string | null
          uploaded_at: string
          week_number: number
        }
        ComputedFields: never
        Insert: {
          back_path?: string | null
          cycle_id: string
          front_path?: string | null
          hunter_id: string
          id?: string
          side_path?: string | null
          uploaded_at?: string
          week_number: number
        }
        Update: {
          back_path?: string | null
          cycle_id?: string
          front_path?: string | null
          hunter_id?: string
          id?: string
          side_path?: string | null
          uploaded_at?: string
          week_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "progress_photos_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "program_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_photos_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      system_quest_completions: {
        Row: {
          completed_at: string
          hunter_id: string
          id: string
          note: string | null
          system_quest_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          hunter_id: string
          id?: string
          note?: string | null
          system_quest_id: string
        }
        Update: {
          completed_at?: string
          hunter_id?: string
          id?: string
          note?: string | null
          system_quest_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_quest_completions_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_quest_completions_system_quest_id_fkey"
            columns: ["system_quest_id"]
            isOneToOne: false
            referencedRelation: "system_quests"
            referencedColumns: ["id"]
          },
        ]
      }
      system_quests: {
        Row: {
          class_type: string
          created_at: string
          created_by: string | null
          description: string
          due_date: string | null
          id: string
          is_active: boolean
          title: string
          week_number: number | null
          xp_base: number
        }
        ComputedFields: never
        Insert: {
          class_type: string
          created_at?: string
          created_by?: string | null
          description: string
          due_date?: string | null
          id?: string
          is_active?: boolean
          title: string
          week_number?: number | null
          xp_base?: number
        }
        Update: {
          class_type?: string
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string | null
          id?: string
          is_active?: boolean
          title?: string
          week_number?: number | null
          xp_base?: number
        }
        Relationships: [
          {
            foreignKeyName: "system_quests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      titles: {
        Row: {
          badge_color: string
          code: string
          description: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          badge_color?: string
          code: string
          description: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          badge_color?: string
          code?: string
          description?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      weekly_checkins: {
        Row: {
          bodyweight_kg: number
          cycle_id: string
          fatigue_score: number
          fitness_test_pr: string | null
          focus_measurement_cm: number | null
          hunter_id: string
          id: string
          is_late: boolean
          notes: string | null
          overall_health_score: number
          readiness_score: number | null
          sleep_score: number
          soreness_score: number
          stress_score: number
          submitted_at: string
          week_number: number
        }
        ComputedFields: never
        Insert: {
          bodyweight_kg: number
          cycle_id: string
          fatigue_score: number
          fitness_test_pr?: string | null
          focus_measurement_cm?: number | null
          hunter_id: string
          id?: string
          is_late?: boolean
          notes?: string | null
          overall_health_score: number
          readiness_score?: number | null
          sleep_score: number
          soreness_score: number
          stress_score: number
          submitted_at?: string
          week_number: number
        }
        Update: {
          bodyweight_kg?: number
          cycle_id?: string
          fatigue_score?: number
          fitness_test_pr?: string | null
          focus_measurement_cm?: number | null
          hunter_id?: string
          id?: string
          is_late?: boolean
          notes?: string | null
          overall_health_score?: number
          readiness_score?: number | null
          sleep_score?: number
          soreness_score?: number
          stress_score?: number
          submitted_at?: string
          week_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_checkins_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "program_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_checkins_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          coach_cue: string | null
          created_at: string
          exercise_name: string
          id: string
          is_main_quest: boolean
          metric_type: string
          order_index: number
          target_intensity: string | null
          target_reps: string
          target_sets: number
          target_weight: number | null
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          coach_cue?: string | null
          created_at?: string
          exercise_name: string
          id?: string
          is_main_quest?: boolean
          metric_type: string
          order_index?: number
          target_intensity?: string | null
          target_reps?: string
          target_sets?: number
          target_weight?: number | null
          workout_id: string
        }
        Update: {
          coach_cue?: string | null
          created_at?: string
          exercise_name?: string
          id?: string
          is_main_quest?: boolean
          metric_type?: string
          order_index?: number
          target_intensity?: string | null
          target_reps?: string
          target_sets?: number
          target_weight?: number | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          completed_at: string | null
          created_at: string
          day_index: number
          id: string
          is_completed: boolean
          program_week_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          day_index: number
          id?: string
          is_completed?: boolean
          program_week_id: string
          title: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          day_index?: number
          id?: string
          is_completed?: boolean
          program_week_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "workouts_program_week_id_fkey"
            columns: ["program_week_id"]
            isOneToOne: false
            referencedRelation: "program_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_ledger: {
        Row: {
          base_xp: number
          created_at: string
          description: string
          discipline_multiplier: number
          final_xp: number
          hunter_id: string
          id: string
          season_month: string
          source_ref_id: string | null
          source_type: string
          week_key: string
          xp_delta: number
        }
        ComputedFields: never
        Insert: {
          base_xp?: number
          created_at?: string
          description: string
          discipline_multiplier?: number
          final_xp?: number
          hunter_id: string
          id?: string
          season_month?: string
          source_ref_id?: string | null
          source_type: string
          week_key?: string
          xp_delta: number
        }
        Update: {
          base_xp?: number
          created_at?: string
          description?: string
          discipline_multiplier?: number
          final_xp?: number
          hunter_id?: string
          id?: string
          season_month?: string
          source_ref_id?: string | null
          source_type?: string
          week_key?: string
          xp_delta?: number
        }
        Relationships: [
          {
            foreignKeyName: "xp_ledger_hunter_id_fkey"
            columns: ["hunter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      coach_approve_awakening: {
        Args: {
          p_class_type?: string
          p_start_date?: string
          p_submission_id: string
        }
        Returns: Json
      }
      coach_reject_awakening: {
        Args: { p_note?: string; p_submission_id: string }
        Returns: Json
      }
      coach_set_member_role: {
        Args: { p_role: string; p_user_id: string }
        Returns: Json
      }
      coach_set_penalty_zone: {
        Args: { p_enable: boolean; p_hunter_id: string; p_reason?: string }
        Returns: Json
      }
      coach_update_hunter_metrics: {
        Args: {
          p_discipline_rate?: number
          p_fitness_test_pr?: string
          p_focus_measurement_cm?: number
          p_focus_measurement_label?: string
          p_hunter_id: string
        }
        Returns: Json
      }
      complete_system_quest: {
        Args: { p_note?: string; p_system_quest_id: string }
        Returns: Json
      }
      complete_workout_quest: { Args: { p_workout_id: string }; Returns: Json }
      get_leaderboard: {
        Args: { p_month?: string }
        Returns: {
          active_title: string
          class_type: string
          current_level: number
          current_rank: string
          display_name: string
          is_self: boolean
          month_xp: number
          rank_position: number
          streak_weeks: number
          total_hunters: number
          total_xp: number
        }[]
      }
      record_exercise_set: {
        Args: {
          p_reps: number
          p_rir_rpe?: number
          p_set_number: number
          p_weight: number
          p_workout_exercise_id: string
        }
        Returns: Json
      }
      record_progress_photos: {
        Args: {
          p_back_path?: string
          p_cycle_id: string
          p_front_path?: string
          p_side_path?: string
          p_week_number: number
        }
        Returns: Json
      }
      submit_weekly_checkin:
        | {
            Args: {
              p_bodyweight: number
              p_cycle_id: string
              p_fatigue: number
              p_is_late?: boolean
              p_notes?: string
              p_sleep: number
              p_soreness: number
              p_stress: number
              p_week_number: number
            }
            Returns: Json
          }
        | {
            Args: {
              p_bodyweight: number
              p_cycle_id: string
              p_fatigue: number
              p_fitness_test_pr?: string
              p_focus_measurement_cm?: number
              p_notes?: string
              p_readiness_score?: number
              p_sleep: number
              p_soreness: number
              p_stress: number
              p_week_number: number
            }
            Returns: Json
          }
      toggle_daily_quest: {
        Args: { p_completed?: boolean; p_daily_quest_id: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

