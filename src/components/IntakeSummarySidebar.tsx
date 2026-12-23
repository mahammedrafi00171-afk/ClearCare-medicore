import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Edit3, ShieldAlert } from 'lucide-react';
import type { IntakeStepKey, PatientDraft, TriageAssessment } from '../types/patient';
import { calculateCompletion, formatReadableDate, getUrgencyPresentation } from '../utils/intake';

interface IntakeSummarySidebarProps {
  draft: PatientDraft;
  triage: TriageAssessment;
  onEditStep: (step: Exclude<IntakeStepKey, 'review'>) => void;
  onSubmit: () => void;
  onLoadSample: () => void;
  onReset: () => void;
  submitting: boolean;
  submitError: string | null;
}

interface SummaryRow {
  label: string;
  value: string;
  step: Exclude<IntakeStepKey, 'review'>;
  mono?: boolean;
}

export function IntakeSummarySidebar({
  draft,
  triage,
  onEditStep,
  onSubmit,
  onLoadSample,
  onReset,
  submitting,
  submitError,
}: IntakeSummarySidebarProps) {
  const completion = calculateCompletion(draft);
  const urgencyMeta = getUrgencyPresentation(triage.urgency);
  const canSubmit = completion.missingEssential.length === 0;

  const rows: SummaryRow[] = [
    { label: 'Full name', value: draft.fullName, step: 'identity' },
    { label: 'Date of birth', value: draft.dateOfBirth ? formatReadableDate(draft.dateOfBirth) : '', step: 'identity', mono: true },
    { label: 'Phone', value: draft.phone, step: 'contact', mono: true },
    { label: 'Emergency contact', value: draft.emergencyContactName ? `${draft.emergencyContactName}${draft.emergencyContactRelation ? ` (${draft.emergencyContactRelation})` : ''}` : '', step: 'contact' },
    { label: 'Reason for visit', value: draft.reasonForVisit, step: 'visit' },
    { label: 'Duration', value: draft.symptomDuration, step: 'visit' },
    { label: 'Allergies', value: draft.allergies, step: 'medical' },
    { label: 'Medications', value: draft.currentMedications, step: 'medical' },
    {
      label: 'Coverage',
      value:
        draft.insuranceType === 'self-pay'
          ? 'Self-pay'
          : draft.insuranceProvider
            ? `${draft.insuranceProvider}${draft.policyNumber ? ` · ${draft.policyNumber}` : ''}`
            : '',
      step: 'insurance',
    },
  ];

  return (
    <aside
      aria-label="Live registration summary"
      className="bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl p-6 lg:sticky lg:top-24"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-semibold text-[#112220] dark:text-[#edf4f2]">
          Intake summary
        </h2>
        <span className="font-mono text-sm font-medium tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
          {completion.percent}%
        </span>
      </div>

      {/* Hairline progress meter */}
      <div
        role="progressbar"
        aria-valuenow={completion.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Registration completion"
        className="mt-3 h-2 w-full rounded-full bg-[#eaf0ee] dark:bg-[#1d2b28] overflow-hidden"
      >
        <div
          className="h-full bg-[#0f766e] dark:bg-[#2dd4bf] transition-transform duration-200 origin-left"
          style={{ transform: `scaleX(${completion.percent / 100})` }}
        />
      </div>
      <p className="mt-2 text-xs text-[#647a75] dark:text-[#859e98] tabular-nums">
        {completion.completedCount} of {completion.totalCount} details completed · Saved locally in this browser
      </p>

      {/* Emergency notice if flagged */}
      {triage.redFlagNotice && (
        <div
          role="alert"
          className="mt-5 p-4 rounded-lg border border-[#fecaca] dark:border-[#7f1d1d] bg-[#fef2f2] dark:bg-[#2a1212] text-[#991b1b] dark:text-[#fecaca]"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Emergency notice</p>
              <p className="mt-1 text-xs leading-relaxed">{triage.redFlagNotice}</p>
            </div>
          </div>
        </div>
      )}

      {/* Intake Routing Preview */}
      <div className="mt-5 pt-5 border-t border-[#e7eeec] dark:border-[#1e2d2a]">
        <div className="flex items-center justify-between gap-2 text-xs text-[#647a75] dark:text-[#859e98]">
          <span>Suggested routing</span>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-medium whitespace-nowrap ${urgencyMeta.classes}`}
          >
            {triage.urgency === 'urgent' ? (
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            ) : triage.urgency === 'priority' ? (
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {urgencyMeta.label}
          </span>
        </div>
        <p className="mt-2 text-sm font-semibold text-[#112220] dark:text-[#edf4f2]">
          {triage.recommendedDepartment}
        </p>
        <p className="mt-1 text-xs text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
          {triage.reasoning} Intake routing is informational only and not a medical diagnosis.
        </p>
      </div>

      {/* Live extracted fields */}
      <div className="mt-5 pt-5 border-t border-[#e7eeec] dark:border-[#1e2d2a] divide-y divide-[#eef3f1] dark:divide-[#1a2724]">
        {rows.map((row) => (
          <button
            key={row.label}
            type="button"
            onClick={() => onEditStep(row.step)}
            className="group w-full py-2.5 flex items-start justify-between gap-3 text-left cursor-pointer hover:bg-[#f6f8f7] dark:hover:bg-[#172320] -mx-2 px-2 rounded-md transition-colors"
            title={`Edit ${row.label}`}
          >
            <span className="text-xs text-[#647a75] dark:text-[#859e98] shrink-0 pt-0.5">
              {row.label}
            </span>
            <span className="flex items-center gap-1.5 min-w-0">
              <span
                className={`text-sm text-right truncate max-w-[190px] ${
                  row.value
                    ? 'text-[#112220] dark:text-[#edf4f2] font-medium'
                    : 'text-[#8ba09b] dark:text-[#5d7570]'
                } ${row.mono ? 'font-mono text-xs tabular-nums' : ''}`}
              >
                {row.value || 'Not added'}
              </span>
              <Edit3
                className="w-3.5 h-3.5 text-[#647a75] opacity-0 group-hover:opacity-100 shrink-0 transition-opacity"
                aria-hidden="true"
              />
            </span>
          </button>
        ))}
      </div>

      {/* Missing essential hint */}
      {!canSubmit && (
        <p className="mt-4 text-xs text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
          To complete registration, add: <span className="font-medium text-[#112220] dark:text-[#edf4f2]">{completion.missingEssential.join(', ')}</span>.
        </p>
      )}

      {submitError && (
        <p role="alert" className="mt-3 text-xs text-[#b91c1c] dark:text-[#fca5a5]">
          {submitError}
        </p>
      )}

      {/* Primary Action */}
      <button
        type="button"
        onClick={onSubmit}
        disabled={submitting}
        className={`mt-5 w-full min-h-[46px] px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
          canSubmit
            ? 'bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e]'
            : 'bg-[#e7eeec] dark:bg-[#1e2d2a] text-[#455a56] dark:text-[#a7bdb8] hover:bg-[#dce4e1] dark:hover:bg-[#273834]'
        }`}
      >
        <span>{submitting ? 'Preparing check-in pass...' : canSubmit ? 'Submit registration' : 'Finish missing fields'}</span>
        {!submitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
      </button>

      {/* Secondary utility actions */}
      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={onLoadSample}
          className="py-1.5 text-[#0f766e] dark:text-[#2dd4bf] hover:underline font-medium cursor-pointer"
        >
          Fill sample patient
        </button>
        <button
          type="button"
          onClick={onReset}
          className="py-1.5 text-[#647a75] dark:text-[#859e98] hover:text-[#112220] dark:hover:text-[#edf4f2] hover:underline cursor-pointer"
        >
          Clear draft
        </button>
      </div>
    </aside>
  );
}
