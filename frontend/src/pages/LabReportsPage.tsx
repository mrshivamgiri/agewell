import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LAB_SAMPLE_PDF_URL,
  deleteLabReport,
  extractLabReport,
  fetchPhenoAgeMetadata,
  listLabReports,
  uploadLabPdf,
  validateLabBiomarkers,
} from "@/services/api";
import type {
  ConfirmedLabHandoffState,
  ConfidenceLevel,
  ExtractedBiomarkerCandidate,
  LabBiomarkerConfirmationItem,
  LabExtractResponse,
  LabReportSummary,
  LabValidateResponse,
} from "@/types/labs";
import type { PhenoAgeMetadataResponse } from "@/types/phenoage";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  if (level === "high") {
    return (
      <Badge variant="ok">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        High
      </Badge>
    );
  }
  if (level === "medium") {
    return (
      <Badge variant="accent">Medium</Badge>
    );
  }
  return (
    <Badge variant="warn">
      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      Verify
    </Badge>
  );
}

function ReportStatusBadge({ status }: { status: LabReportSummary["status"] }) {
  if (status === "confirmed") {
    return (
      <Badge variant="ok">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Confirmed
      </Badge>
    );
  }
  if (status === "extracted") {
    return <Badge variant="accent">Needs Review</Badge>;
  }
  return <Badge variant="neutral">Uploaded</Badge>;
}

export function LabReportsPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [metadata, setMetadata] = useState<PhenoAgeMetadataResponse | null>(null);
  const [reports, setReports] = useState<LabReportSummary[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);

  const [dragging, setDragging] = useState(false);
  const [processingStage, setProcessingStage] = useState<
    "idle" | "uploading" | "extracting" | "validating"
  >("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [extraction, setExtraction] = useState<LabExtractResponse | null>(null);
  const [candidateMap, setCandidateMap] = useState<
    Record<string, ExtractedBiomarkerCandidate>
  >({});
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [editUnits, setEditUnits] = useState<Record<string, string>>({});
  const [userConfirmed, setUserConfirmed] = useState(false);
  const [showRawText, setShowRawText] = useState(false);

  const [validationResult, setValidationResult] = useState<LabValidateResponse | null>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    setLoadingReports(true);
    try {
      const [metaData, reportList] = await Promise.all([
        fetchPhenoAgeMetadata(),
        listLabReports(),
      ]);
      setMetadata(metaData);
      setReports(reportList);
      setEditUnits((prev) => {
        const next = { ...prev };
        for (const spec of metaData.biomarkers) {
          if (!next[spec.key]) next[spec.key] = spec.model_unit;
        }
        return next;
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to connect to the FastAPI lab report service.",
      );
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const hydrateExtraction = (data: LabExtractResponse) => {
    setExtraction(data);
    setValidationResult(null);
    setUserConfirmed(false);
    const map: Record<string, ExtractedBiomarkerCandidate> = {};
    const nextValues: Record<string, string> = {};
    const nextUnits: Record<string, string> = {};

    for (const c of data.candidates) {
      map[c.key] = c;
      nextValues[c.key] = String(c.value);
      nextUnits[c.key] = c.unit;
    }

    setCandidateMap(map);
    setEditValues(nextValues);
    setEditUnits((prev) => ({ ...prev, ...nextUnits }));
  };

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setValidationResult(null);

    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setErrorMsg("Please select a valid PDF file (.pdf).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg("File exceeds the 10 MB local upload limit.");
      return;
    }

    try {
      setProcessingStage("uploading");
      const uploaded = await uploadLabPdf(file);

      setProcessingStage("extracting");
      const extracted = await extractLabReport(uploaded.report.id);
      hydrateExtraction(extracted);

      const updatedList = await listLabReports();
      setReports(updatedList);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload or extract PDF.",
      );
    } finally {
      setProcessingStage("idle");
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleReExtract = async (reportId: string) => {
    setErrorMsg(null);
    setProcessingStage("extracting");
    try {
      const extracted = await extractLabReport(reportId);
      hydrateExtraction(extracted);
      const updatedList = await listLabReports();
      setReports(updatedList);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to extract report.");
    } finally {
      setProcessingStage("idle");
    }
  };

  const handleDelete = async (reportId: string) => {
    setDeletingId(reportId);
    setErrorMsg(null);
    try {
      await deleteLabReport(reportId);
      if (extraction?.report.id === reportId) {
        setExtraction(null);
        setCandidateMap({});
        setEditValues({});
        setValidationResult(null);
        setUserConfirmed(false);
      }
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete report.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleValidate = async () => {
    if (!metadata || !extraction) return;
    setErrorMsg(null);
    setProcessingStage("validating");

    const biomarkers: Record<string, LabBiomarkerConfirmationItem | null> = {};
    for (const spec of metadata.biomarkers) {
      const raw = (editValues[spec.key] ?? "").trim();
      if (raw === "") {
        biomarkers[spec.key] = null;
        continue;
      }
      const num = Number(raw);
      biomarkers[spec.key] = Number.isFinite(num)
        ? { value: num, unit: editUnits[spec.key] || spec.model_unit }
        : null;
    }

    try {
      const res = await validateLabBiomarkers({
        report_id: extraction.report.id,
        user_confirmed: userConfirmed,
        biomarkers,
      });
      setValidationResult(res);
      const updatedList = await listLabReports();
      setReports(updatedList);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Validation request failed.");
    } finally {
      setProcessingStage("idle");
    }
  };

  const handleSendToPhenoAge = () => {
    if (!validationResult?.valid_for_phenoage || !extraction) return;
    const state: ConfirmedLabHandoffState = {
      sourceFilename: extraction.report.filename,
      biomarkers: validationResult.confirmed_biomarkers,
    };
    navigate("/biological-age", { state });
  };

  const errorByField = new Map<string, string>();
  if (validationResult) {
    for (const err of validationResult.errors) {
      errorByField.set(err.field, err.message);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="ok">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Active · Phase 3
            </Badge>
            <Badge variant="accent">Local PyMuPDF Extraction</Badge>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Lab Report Analyzer
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Upload a PDF laboratory report to extract candidate biomarkers locally. Every
            value requires your explicit review and confirmation before entering the
            PhenoAge engine.
          </p>
        </div>

        <a
          href={LAB_SAMPLE_PDF_URL}
          download="synthetic_lab_report_demo.pdf"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-mint-soft shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download Synthetic Sample PDF
        </a>
      </div>

      {/* Global Error */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-status-err/30 bg-status-err/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: Drag-and-Drop PDF Upload */}
      <Card>
        <CardHeader>
          <CardTitle>1. Upload PDF Report</CardTitle>
          <CardDescription>
            Files stay on your local machine in gitignored{" "}
            <code className="text-xs font-medium text-ink">backend/uploads/</code> and
            can be deleted at any time. Max size: 10 MB.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              dragging
                ? "border-accent bg-accent/5"
                : "border-hairline bg-surface-subtle/40 hover:border-accent/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
            />

            {processingStage === "uploading" || processingStage === "extracting" ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-accent" aria-hidden="true" />
                <p className="text-sm font-medium text-ink">
                  {processingStage === "uploading"
                    ? "Saving PDF locally..."
                    : "Extracting text & biomarker candidates with PyMuPDF..."}
                </p>
                <div className="h-1.5 w-48 overflow-hidden rounded-full bg-hairline/50">
                  <div
                    className={`h-full bg-accent transition-all duration-500 ${
                      processingStage === "uploading" ? "w-1/2" : "w-11/12"
                    }`}
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-mint text-[#0B1F1B]">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-[15px] font-semibold text-ink">
                  Drag and drop your lab report PDF here
                </p>
                <p className="mt-1 text-xs text-muted">
                  Or browse from your device. Try the synthetic sample PDF above to test
                  extraction immediately.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="mt-4"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose PDF File
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Editable Review & Manual Confirmation */}
      {extraction && metadata && (
        <section className="space-y-5 page-enter">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>2. Review &amp; Confirm Extracted Values</CardTitle>
                  <CardDescription>
                    Source: <strong className="text-ink">{extraction.report.filename}</strong>{" "}
                    · {extraction.page_count} page{extraction.page_count === 1 ? "" : "s"} ·{" "}
                    {extraction.candidates.length} of 9 biomarkers detected automatically.
                  </CardDescription>
                </div>
                <Badge variant="warn">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Unconfirmed Draft
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {extraction.warnings.length > 0 && (
                <div className="rounded-xl border border-status-warn/30 bg-status-warn/5 p-3.5 text-xs leading-relaxed text-muted space-y-1">
                  {extraction.warnings.map((w) => (
                    <p key={w}>• {w}</p>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-hairline/60 text-xs uppercase tracking-wider text-muted">
                      <th className="py-3 pr-3 font-medium">Biomarker</th>
                      <th className="py-3 pr-3 font-medium">Value</th>
                      <th className="py-3 pr-3 font-medium">Unit</th>
                      <th className="py-3 pr-3 font-medium">Lab Ref</th>
                      <th className="py-3 pr-3 font-medium">Match</th>
                      <th className="py-3 font-medium">Source Line</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/40">
                    {metadata.biomarkers.map((spec) => {
                      const candidate = candidateMap[spec.key];
                      const fieldError = errorByField.get(spec.key);
                      const selectedUnit = editUnits[spec.key] || spec.model_unit;
                      return (
                        <tr key={spec.key} className="align-top">
                          <td className="py-3 pr-3 font-medium text-ink whitespace-nowrap">
                            {spec.short_name}
                            <span className="block text-[11px] font-normal text-muted">
                              {spec.category}
                            </span>
                          </td>
                          <td className="py-3 pr-3 min-w-[115px]">
                            <Input
                              type="number"
                              step="any"
                              aria-label={`${spec.short_name} extracted value`}
                              placeholder="Enter"
                              value={editValues[spec.key] ?? ""}
                              onChange={(e) => {
                                setEditValues((prev) => ({
                                  ...prev,
                                  [spec.key]: e.target.value,
                                }));
                                setValidationResult(null);
                              }}
                              aria-invalid={Boolean(fieldError)}
                              className="h-9 text-xs"
                            />
                            {fieldError && (
                              <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                                {fieldError}
                              </p>
                            )}
                          </td>
                          <td className="py-3 pr-3 min-w-[110px]">
                            {spec.supported_units.length > 1 ? (
                              <select
                                aria-label={`${spec.short_name} unit`}
                                value={selectedUnit}
                                onChange={(e) => {
                                  setEditUnits((prev) => ({
                                    ...prev,
                                    [spec.key]: e.target.value,
                                  }));
                                  setValidationResult(null);
                                }}
                                className="h-9 w-full rounded-xl border border-hairline bg-surface px-2 text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                              >
                                {spec.supported_units.map((opt) => (
                                  <option key={opt.unit} value={opt.unit}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="inline-flex h-9 items-center px-2 text-xs text-muted">
                                {spec.supported_units[0].label}
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-3 text-xs text-muted whitespace-nowrap">
                            {candidate?.reference_range ?? `${spec.ref_low}–${spec.ref_high}`}
                          </td>
                          <td className="py-3 pr-3">
                            {candidate ? (
                              <ConfidenceBadge level={candidate.confidence} />
                            ) : (
                              <Badge variant="neutral">Missing</Badge>
                            )}
                          </td>
                          <td className="py-3 max-w-[220px]">
                            <p className="truncate font-mono text-[11px] text-muted" title={candidate?.raw_line}>
                              {candidate?.raw_line ?? "Manual entry needed"}
                            </p>
                            {candidate?.note && (
                              <p className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-400">
                                {candidate.note}
                              </p>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Explicit Human-in-the-Loop Confirmation */}
              <div className="rounded-2xl border border-hairline/70 bg-surface-subtle/50 p-4 space-y-4">
                <label className="flex items-start gap-3 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={userConfirmed}
                    onChange={(e) => {
                      setUserConfirmed(e.target.checked);
                      setValidationResult(null);
                    }}
                    className="mt-1 h-4 w-4 rounded border-hairline accent-accent"
                  />
                  <span className="leading-relaxed text-ink">
                    I have reviewed these extracted values, units, and decimals against my
                    original lab report PDF and confirm they are accurate.
                  </span>
                </label>

                {errorByField.has("user_confirmed") && (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {errorByField.get("user_confirmed")}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    onClick={handleValidate}
                    disabled={processingStage === "validating"}
                  >
                    {processingStage === "validating" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    )}
                    Validate Confirmed Values
                  </Button>

                  {validationResult?.valid_for_phenoage && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleSendToPhenoAge}
                    >
                      Open in Biological Age Calculator
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Validation Outcome */}
              {validationResult && (
                <div
                  className={`rounded-2xl border p-4 text-sm ${
                    validationResult.valid_for_phenoage
                      ? "border-status-ok/30 bg-status-ok/10"
                      : "border-status-err/30 bg-status-err/10"
                  }`}
                >
                  {validationResult.valid_for_phenoage ? (
                    <div className="flex items-start gap-2.5 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">
                          All 9 biomarkers confirmed and validated for PhenoAge.
                        </p>
                        <p className="mt-0.5 text-xs opacity-90">
                          Click &ldquo;Open in Biological Age Calculator&rdquo; to pass
                          only these verified structured values into the engine.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1 text-red-700 dark:text-red-300">
                      <p className="font-semibold">
                        Validation incomplete ({validationResult.errors.length} issue
                        {validationResult.errors.length === 1 ? "" : "s"})
                      </p>
                      {validationResult.errors.slice(0, 5).map((err) => (
                        <p key={`${err.field}-${err.code}`} className="text-xs">
                          • {err.message}
                        </p>
                      ))}
                    </div>
                  )}

                  {validationResult.warnings.length > 0 && (
                    <div className="mt-3 border-t border-hairline/40 pt-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                      <p className="font-semibold">Reference range notices:</p>
                      {validationResult.warnings.map((w) => (
                        <p key={`${w.field}-${w.code}`}>• {w.message}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Collapsible Raw Extracted Text */}
              <div className="border-t border-hairline/50 pt-3">
                <button
                  type="button"
                  onClick={() => setShowRawText((prev) => !prev)}
                  className="flex w-full items-center justify-between text-xs font-medium text-muted hover:text-ink"
                >
                  <span>
                    Inspect raw extracted PDF text ({extraction.text_length} characters)
                  </span>
                  {showRawText ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                {showRawText && (
                  <pre className="mt-3 max-h-64 overflow-auto rounded-xl bg-surface-subtle p-4 font-mono text-[11px] leading-relaxed text-ink whitespace-pre-wrap">
                    {extraction.raw_text_preview || "(No selectable text extracted)"}
                  </pre>
                )}
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Stored Reports List */}
      <Card>
        <CardHeader>
          <CardTitle>Stored Reports (Local SQLite)</CardTitle>
          <CardDescription>
            Manage uploaded PDFs stored locally. Deleting a report removes both its
            database entry and PDF file.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingReports ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : reports.length === 0 ? (
            <p className="py-4 text-sm text-muted">
              No uploaded lab reports yet.
            </p>
          ) : (
            <div className="divide-y divide-hairline/50">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-ink">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {report.filename}
                      </p>
                      <p className="text-xs text-muted">
                        {formatBytes(report.size_bytes)} · {report.extracted_count}/9
                        detected · {new Date(report.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <ReportStatusBadge status={report.status} />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleReExtract(report.id)}
                      disabled={processingStage !== "idle"}
                    >
                      Review
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${report.filename}`}
                      onClick={() => void handleDelete(report.id)}
                      disabled={deletingId === report.id}
                      className="text-muted hover:text-red-600 dark:hover:text-red-400"
                    >
                      {deletingId === report.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
