import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Printer,
} from 'lucide-react';
import type { PatientRecord } from '../types/patient';
import {
  formatReadableDate,
  formatTimestamp,
  generateQrMatrix,
  getUrgencyPresentation,
} from '../utils/intake';

interface CheckInPassViewProps {
  record: PatientRecord | null;
  onStartNew: () => void;
  onViewRecords: () => void;
}

export function CheckInPassView({
  record,
  onStartNew,
  onViewRecords,
}: CheckInPassViewProps) {
  const [copied, setCopied] = useState(false);
  const [activeBriefTab, setActiveBriefTab] = useState<'patient' | 'clinician'>('patient');

  const qrMatrix = useMemo(
    () => (record ? generateQrMatrix(`${record.confirmationCode}-${record.fullName}`) : []),
    [record]
  );

  if (!record) {
    return (
      <section className="max-w-2xl mx-auto py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#112220] dark:text-[#edf4f2]">
          No active check-in pass yet
        </h1>
        <p className="mt-3 text-[15px] text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
          Complete a patient registration to receive your confirmation code, arrival checklist, and printable check-in pass.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartNew}
            className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold transition-colors cursor-pointer"
          >
            Start registration
          </button>
          <button
            type="button"
            onClick={onViewRecords}
            className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#d6dfdc] dark:border-[#243632] text-sm font-medium text-[#112220] dark:text-[#edf4f2] hover:bg-[#edf2f0] dark:hover:bg-[#192724] transition-colors cursor-pointer"
          >
            Open saved records
          </button>
        </div>
      </section>
    );
  }

  const urgencyMeta = getUrgencyPresentation(record.triage.urgency);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(record.confirmationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <section className="max-w-4xl mx-auto py-8 sm:py-10 space-y-6 animate-fade-up">
      {/* Header actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onViewRecords}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All saved records
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#d6dfdc] dark:border-[#243632] bg-white dark:bg-[#121c1a] text-sm font-medium text-[#112220] dark:text-[#edf4f2] inline-flex items-center gap-2 hover:bg-[#edf2f0] dark:hover:bg-[#192724] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#15803d] dark:text-[#86efac]" aria-hidden="true" />
                Copied code
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                Copy code
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Print pass
          </button>
        </div>
      </div>

      {/* Main Digital Pass Card */}
      <article className="print-only-card bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl overflow-hidden">
        <div className="p-6 sm:p-8 flex flex-col md:flex-row gap-8 items-start justify-between border-b border-[#e7eeec] dark:border-[#1e2d2a]">
          <div className="space-y-3 flex-1 min-w-0">
            <p className="text-xs font-medium text-[#647a75] dark:text-[#859e98]">
              ClearCare Digital Check-In Pass · Submitted {formatTimestamp(record.submittedAt)}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#112220] dark:text-[#edf4f2]">
              {record.preferredName || record.fullName}
            </h1>
            <p className="text-sm text-[#455a56] dark:text-[#a7bdb8]">
              {record.fullName} · DOB <span className="font-mono tabular-nums">{formatReadableDate(record.dateOfBirth)}</span>
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <div>
                <p className="text-xs text-[#647a75] dark:text-[#859e98]">Confirmation code</p>
                <p className="font-mono text-2xl font-semibold tracking-wider tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
                  {record.confirmationCode}
                </p>
              </div>
              <div className="h-10 w-px bg-[#e7eeec] dark:bg-[#1e2d2a] hidden sm:block" aria-hidden="true" />
              <div>
                <p className="text-xs text-[#647a75] dark:text-[#859e98]">Department routing</p>
                <p className="text-base font-semibold text-[#112220] dark:text-[#edf4f2]">
                  {record.triage.recommendedDepartment}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-medium ${urgencyMeta.classes}`}
              >
                {record.triage.urgency === 'urgent' ? (
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                ) : record.triage.urgency === 'priority' ? (
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {urgencyMeta.label} · {record.status}
              </span>
            </div>
          </div>

          {/* Deterministic SVG Check-In QR */}
          <div className="shrink-0 self-center md:self-start text-center">
            <div className="p-3 bg-white border border-[#dce4e1] rounded-lg inline-block">
              <svg
                width="112"
                height="112"
                viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                role="img"
                aria-label={`Check-in code graphic for ${record.confirmationCode}`}
                shapeRendering="crispEdges"
              >
                <rect width={qrMatrix.length} height={qrMatrix.length} fill="#ffffff" />
                {qrMatrix.map((row, r) =>
                  row.map((filled, c) =>
                    filled ? (
                      <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#112220" />
                    ) : null
                  )
                )}
              </svg>
            </div>
            <p className="mt-2 font-mono text-[11px] tabular-nums text-[#647a75] dark:text-[#859e98]">
              Scan at reception kiosk
            </p>
          </div>
        </div>

        {/* Summary Toggle: Patient checklist vs Clinician handoff */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="no-print flex items-center gap-1 p-1 bg-[#edf2f0] dark:bg-[#0e1615] rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setActiveBriefTab('patient')}
              className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeBriefTab === 'patient'
                  ? 'bg-white dark:bg-[#182522] text-[#112220] dark:text-[#edf4f2] shadow-sm'
                  : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
              }`}
            >
              Before your arrival
            </button>
            <button
              type="button"
              onClick={() => setActiveBriefTab('clinician')}
              className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeBriefTab === 'clinician'
                  ? 'bg-white dark:bg-[#182522] text-[#112220] dark:text-[#edf4f2] shadow-sm'
                  : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
              }`}
            >
              Clinician handoff brief
            </button>
          </div>

          {activeBriefTab === 'patient' ? (
            <div className="space-y-4">
              <p className="text-[15px] text-[#112220] dark:text-[#edf4f2] leading-relaxed">
                {record.summary?.arrivalInstructions ||
                  'Please arrive 10 minutes ahead of your appointment window and check in at the front desk using your confirmation code.'}
              </p>

              <ul className="space-y-2.5">
                {(record.summary?.patientChecklist?.length
                  ? record.summary.patientChecklist
                  : [
                      'Bring a valid photo ID.',
                      record.insuranceType === 'insured'
                        ? `Bring your ${record.insuranceProvider || 'health insurance'} card.`
                        : 'No insurance card needed for self-pay registration.',
                      'Bring a list of any recent medications or prior lab results.',
                    ]
                ).map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-[#455a56] dark:text-[#a7bdb8]"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#0f766e] dark:text-[#2dd4bf] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <p className="pt-2 text-xs text-[#647a75] dark:text-[#859e98] tabular-nums">
                Estimated desk check-in time: {record.summary?.estimatedCheckInMinutes || 10} minutes · Preferred slot: {record.visitPreference || 'First available'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-[15px] text-[#112220] dark:text-[#edf4f2] leading-relaxed">
                {record.summary?.clinicianBrief ||
                  `${record.fullName} is registering for ${record.reasonForVisit || 'an outpatient consultation'}. Duration: ${record.symptomDuration || 'Not specified'}. Pain level: ${record.painLevel}/10. Allergies: ${record.allergies || 'Not provided'}. Medications: ${record.currentMedications || 'Not provided'}.`}
              </p>
            </div>
          )}

          {/* Details grid */}
          <dl className="pt-6 border-t border-[#e7eeec] dark:border-[#1e2d2a] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5 text-sm">
            <div>
              <dt className="text-xs text-[#647a75] dark:text-[#859e98]">Reason for visit</dt>
              <dd className="mt-1 font-medium text-[#112220] dark:text-[#edf4f2]">
                {record.reasonForVisit || 'Not specified'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#647a75] dark:text-[#859e98]">Duration / Pain</dt>
              <dd className="mt-1 font-medium text-[#112220] dark:text-[#edf4f2] tabular-nums">
                {record.symptomDuration || 'Not specified'} · {record.painLevel}/10
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#647a75] dark:text-[#859e98]">Allergies</dt>
              <dd className="mt-1 font-medium text-[#112220] dark:text-[#edf4f2]">
                {record.allergies || 'None reported'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#647a75] dark:text-[#859e98]">Current medications</dt>
              <dd className="mt-1 font-medium text-[#112220] dark:text-[#edf4f2]">
                {record.currentMedications || 'None reported'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#647a75] dark:text-[#859e98]">Contact phone</dt>
              <dd className="mt-1 font-mono text-xs font-medium text-[#112220] dark:text-[#edf4f2] tabular-nums">
                {record.phone || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#647a75] dark:text-[#859e98]">Coverage</dt>
              <dd className="mt-1 font-medium text-[#112220] dark:text-[#edf4f2]">
                {record.insuranceType === 'self-pay'
                  ? 'Self-pay'
                  : record.insuranceProvider || 'Not specified'}
              </dd>
            </div>
          </dl>
        </div>
      </article>

      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={onStartNew}
          className="min-h-[44px] px-5 py-2 rounded-lg border border-[#d6dfdc] dark:border-[#243632] bg-white dark:bg-[#121c1a] text-sm font-medium text-[#112220] dark:text-[#edf4f2] hover:bg-[#edf2f0] dark:hover:bg-[#192724] transition-colors cursor-pointer"
        >
          Register another patient
        </button>
      </div>
    </section>
  );
}
