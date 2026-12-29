export type ReportStatus = "uploaded" | "extracted" | "confirmed";
export type ConfidenceLevel = "high" | "medium" | "low";

export interface LabReportSummary {
  id: string;
  filename: string;
  size_bytes: number;
  page_count: number | null;
  status: ReportStatus;
  extracted_count: number;
  created_at: string;
  updated_at: string;
}

export interface ExtractedBiomarkerCandidate {
  key: string;
  name: string;
  value: number;
  unit: string;
  raw_unit: string;
  reference_range: string | null;
  raw_line: string;
  confidence: ConfidenceLevel;
  note: string | null;
}

export interface LabUploadResponse {
  report: LabReportSummary;
  message: string;
}

export interface LabExtractResponse {
  report: LabReportSummary;
  page_count: number;
  text_length: number;
  raw_text_preview: string;
  candidates: ExtractedBiomarkerCandidate[];
  missing_biomarkers: string[];
  warnings: string[];
  needs_confirmation: boolean;
}

export interface LabBiomarkerConfirmationItem {
  value: number;
  unit: string;
}

export interface LabValidationIssue {
  field: string;
  code: string;
  message: string;
}

export interface LabValidateResponse {
  valid_for_phenoage: boolean;
  user_confirmed: boolean;
  confirmed_biomarkers: Record<string, LabBiomarkerConfirmationItem>;
  errors: LabValidationIssue[];
  warnings: LabValidationIssue[];
  missing_biomarkers: string[];
  report: LabReportSummary | null;
}

export interface UserDataSummaryResponse {
  storage_backend: string;
  database_description: string;
  report_count: number;
  total_upload_bytes: number;
  reports: LabReportSummary[];
}

export interface DeleteAllDataResponse {
  deleted_reports: number;
  message: string;
}

export interface ConfirmedLabHandoffState {
  sourceFilename: string;
  biomarkers: Record<string, LabBiomarkerConfirmationItem>;
}
