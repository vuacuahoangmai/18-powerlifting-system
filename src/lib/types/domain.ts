export type UserRole = 'head_coach' | 'assistant_coach' | 'hunter';

export type ClassType = 'FITNESS' | 'STRENGTH_POWER' | 'HYBRID';

export type RankCode = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export type WeekStatus = 'locked' | 'draft' | 'published' | 'completed';

export type MetricType = 'RIR' | 'RPE_PCT';

export type OnboardingStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type ThemePreference = 'miami_vice' | 'system_dark' | 'system_light';

export interface MacroWeek {
  week_number: number;
  phase_name: string;
}

export interface TemplateExerciseItem {
  order_index: number;
  exercise_name: string;
  is_main_quest: boolean;
  metric_type: MetricType;
  target_sets: number;
  target_reps: string;
  target_intensity: string | null;
  target_weight?: number | null;
  coach_cue?: string | null;
}

export interface TemplateDayItem {
  day_index: number;
  title: string;
  exercises: TemplateExerciseItem[];
}

export interface ProgressionSuggestionItem {
  exercise_name: string;
  previous_weight: number | null;
  suggested_weight: number | null;
  previous_reps: string;
  suggested_reps: string;
  previous_intensity: string | null;
  suggested_intensity: string | null;
  set_delta: number;
  rationale: string;
}

export interface WeekSystemSuggestion {
  status: 'PROGRESSIVE_OVERLOAD' | 'STABILIZE' | 'FATIGUE_ALERT' | 'PHASE_TRANSITION';
  philosophy_label?: string;
  headline: string;
  summary: string;
  completion_rate: number;
  latest_vit: number | null;
  latest_readiness?: number | null;
  fatigue_alert: boolean;
  items: ProgressionSuggestionItem[];
}

export type ExerciseEffortTier = 'ME' | 'DE' | 'RE' | 'HYPERTROPHY';

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  muscle_group: string;
  movement_pattern: string;
  equipment: string;
  effort_tier: ExerciseEffortTier;
  suitable_classes: ClassType[];
  is_big3: boolean;
  default_metric: MetricType;
  rp_mev_sets: number | null;
  rp_mav_sets: number | null;
  rp_mrv_sets: number | null;
  substitutes: string[];
  coach_cue: string | null;
}

export interface LeaderboardRow {
  rank_position: number;
  is_self: boolean;
  display_name: string;
  class_type: ClassType | null;
  current_level: number;
  current_rank: RankCode;
  month_xp: number;
  total_xp: number;
  streak_weeks: number; // Carries streak_days from get_leaderboard RPC
  active_title: string | null;
  total_hunters: number;
}

export interface DailyQuestItem {
  id: string;
  title: string;
  description: string | null;
  target_label: string | null;
  sort_order: number;
  is_completed: boolean;
}

export interface SystemQuestItem {
  id: string;
  class_type: ClassType;
  title: string;
  description: string;
  xp_base: number;
  week_number: number | null;
  due_date: string | null;
  is_completed: boolean;
  completed_note: string | null;
}

export interface TelemetryPoint {
  week: string;
  weekNumber: number;
  progression: number | null;
  discipline: number | null;
  bodyweight: number | null;
  vit: number | null;
}
