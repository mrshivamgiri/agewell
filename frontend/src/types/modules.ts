export interface LifestyleParams {
  sleep_hours: number;
  caffeine_mg: number;
  caffeine_hour: number;
  bedtime_hour: number;
  caffeine_half_life_hours: number;
  weekly_moderate_minutes: number;
  weekly_vigorous_minutes: number;
  meal_carbs_g: number;
  glycemic_factor: number;
  post_meal_walk_minutes: number;
}

export interface LifestyleResultBlock {
  caffeine: {
    at_bedtime_mg: number;
    half_life_hours: number;
    series: Array<{ hour_offset: number; clock_hour: number; remaining_mg: number }>;
  };
  sleep: {
    effective_sleep_hours: number;
    caffeine_penalty_hours: number;
    day7_sleep_debt_hours: number;
    day7_alertness_index: number;
    series: Array<{
      day: number;
      effective_sleep_h: number;
      sleep_debt_h: number;
      alertness_index: number;
    }>;
  };
  glucose_insulin: {
    baseline_mmol_l: number;
    peak_glucose_mmol_l: number;
    peak_glucose_mg_dl: number;
    incremental_auc_mmol_min: number;
    walk_damping_pct: number;
    series: Array<{
      minute: number;
      glucose_mmol_l: number;
      glucose_mg_dl: number;
      insulin_index: number;
    }>;
  };
  activity: {
    weekly_moderate_equivalent_min: number;
    weekly_met_minutes: number;
    who_target_ratio: number;
    who_min_met: number;
  };
  assumptions: string[];
}

export interface LifestyleSimulateResponse {
  baseline: LifestyleResultBlock;
  comparison: LifestyleResultBlock | null;
  notice: string;
}

export interface ActivityOption {
  id: string;
  label: string;
  base_met: number;
}

export interface FitnessLog {
  id: string;
  activity_date: string;
  activity_type: string;
  duration_minutes: number;
  intensity: "light" | "moderate" | "vigorous";
  body_weight_kg: number | null;
  avg_heart_rate_bpm: number | null;
  effective_met: number;
  estimated_kcal: number | null;
  heart_rate_zone: string | null;
  notes: string | null;
  is_synthetic: boolean;
  created_at: string;
}

export interface SocialMetadataDay {
  date: string;
  outgoing_count: number;
  incoming_count: number;
  avg_response_minutes: number | null;
}

export interface SocialAnalyzeResponse {
  days_analyzed: number;
  total_interactions: number;
  total_outgoing: number;
  total_incoming: number;
  avg_daily_interactions: number;
  daily_variability_sd: number;
  incoming_to_outgoing_ratio: number | null;
  avg_response_minutes: number | null;
  timeline: Array<{
    date: string;
    outgoing_count: number;
    incoming_count: number;
    total_interactions: number;
    avg_response_minutes: number | null;
  }>;
  limitations: string[];
  is_synthetic: boolean;
}

export interface CoachProviderStatus {
  id: "gemini" | "groq";
  name: string;
  configured: boolean;
  model: string;
}

export interface CoachStatusResponse {
  default_provider: string;
  any_configured: boolean;
  providers: CoachProviderStatus[];
  privacy_note: string;
}

export interface CoachChatResponse {
  reply: string;
  provider_used: string;
  model: string;
  validation_status: "passed" | "flagged";
  validation_notes: string[];
  grounded_with_verified_data: boolean;
}
