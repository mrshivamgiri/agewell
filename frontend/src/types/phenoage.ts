export interface BiomarkerUnitOption {
  unit: string;
  label: string;
  description: string;
}

export interface BiomarkerSpec {
  key: string;
  name: string;
  short_name: string;
  category: string;
  model_unit: string;
  supported_units: BiomarkerUnitOption[];
  hard_min: number;
  hard_max: number;
  ref_low: number;
  ref_high: number;
  coefficient: number;
  log_transform: boolean;
  note: string;
}

export interface PhenoAgeMetadataResponse {
  model_name: string;
  citation: string;
  intercept: number;
  chronological_age_coefficient: number;
  chronological_age_min: number;
  chronological_age_max: number;
  gompertz_gamma: number;
  horizon_months: number;
  phenoage_offset: number;
  phenoage_scale: number;
  phenoage_denominator: number;
  limitations: string[];
  biomarkers: BiomarkerSpec[];
}

export interface BiomarkerInputPayload {
  value: number;
  unit: string;
}

export interface PhenoAgeCalculateRequest {
  chronological_age_years: number | null;
  biomarkers: Record<string, BiomarkerInputPayload | null>;
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export type RangeStatus = "low" | "within_reference" | "high" | "not_applicable";

export interface TermContribution {
  key: string;
  name: string;
  short_name: string;
  category: string;
  input_value: number;
  input_unit: string;
  model_value: number;
  model_unit: string;
  transformed_value: number;
  transform_label: string;
  coefficient: number;
  contribution: number;
  ref_low: number | null;
  ref_high: number | null;
  range_status: RangeStatus;
}

export interface PhenoAgeCalculateResponse {
  phenoage_years: number;
  chronological_age_years: number;
  age_delta_years: number;
  mortality_score_10yr: number;
  linear_predictor_xb: number;
  intercept: number;
  contributions: TermContribution[];
  warnings: ValidationIssue[];
  model_name: string;
  citation: string;
  gompertz_gamma: number;
  horizon_months: number;
  limitations: string[];
}

export interface SyntheticDemoPanelResponse {
  label: string;
  is_synthetic: boolean;
  disclaimer: string;
  chronological_age_years: number;
  biomarkers: Record<string, BiomarkerInputPayload>;
}

export interface SavedPhenoAgeSummary {
  phenoage_years: number;
  chronological_age_years: number;
  age_delta_years: number;
  computed_at: string;
  is_synthetic: boolean;
}
