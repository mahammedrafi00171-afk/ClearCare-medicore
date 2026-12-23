import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { IntakeStepKey, PatientDraft } from '../types/patient';
import { STEP_META, STEP_ORDER } from '../utils/intake';

interface ClassicFormWizardProps {
  draft: PatientDraft;
  activeStep: Exclude<IntakeStepKey, 'review'>;
  onChangeStep: (step: Exclude<IntakeStepKey, 'review'>) => void;
  onUpdateDraft: (patch: Partial<PatientDraft>) => void;
  onSubmit: () => void;
  submitting: boolean;
  fieldErrors: Partial<Record<keyof PatientDraft, string>>;
}

const inputBase =
  'w-full min-h-[46px] rounded-lg border border-[#cfd9d6] dark:border-[#263834] bg-[#f9fbfa] dark:bg-[#0e1615] px-4 py-2.5 text-[15px] text-[#112220] dark:text-[#edf4f2] placeholder:text-[#7c928d] dark:placeholder:text-[#5d7570] focus:border-[#0f766e] dark:focus:border-[#2dd4bf] transition-colors';

const labelBase =
  'block text-sm font-medium text-[#112220] dark:text-[#edf4f2] mb-1.5';

const errorBase =
  'mt-1.5 text-xs text-[#b91c1c] dark:text-[#fca5a5]';

export function ClassicFormWizard({
  draft,
  activeStep,
  onChangeStep,
  onUpdateDraft,
  onSubmit,
  submitting,
  fieldErrors,
}: ClassicFormWizardProps) {
  const stepIndex = STEP_ORDER.indexOf(activeStep);
  const currentMeta = STEP_META[activeStep];

  const handleBack = () => {
    if (stepIndex > 0) {
      onChangeStep(STEP_ORDER[stepIndex - 1] as Exclude<IntakeStepKey, 'review'>);
    }
  };

  const handleNext = () => {
    if (stepIndex < STEP_ORDER.length - 1) {
      onChangeStep(STEP_ORDER[stepIndex + 1] as Exclude<IntakeStepKey, 'review'>);
    } else {
      onSubmit();
    }
  };

  return (
    <div className="bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl overflow-hidden">
      {/* Step tabs */}
      <div
        role="tablist"
        aria-label="Registration steps"
        className="px-4 sm:px-6 py-3 border-b border-[#e7eeec] dark:border-[#1e2d2a] bg-[#f9fbfa] dark:bg-[#0f1716] flex items-center gap-1 overflow-x-auto"
      >
        {STEP_ORDER.map((stepKey, idx) => {
          const typedKey = stepKey as Exclude<IntakeStepKey, 'review'>;
          const isActive = typedKey === activeStep;
          const isPast = idx < stepIndex;
          return (
            <button
              key={typedKey}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeStep(typedKey)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-[#182522] text-[#0f766e] dark:text-[#2dd4bf] border border-[#dce4e1] dark:border-[#263834]'
                  : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
              }`}
            >
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive || isPast ? 'text-[#0f766e] dark:text-[#2dd4bf]' : 'text-[#7c928d]'
                }`}
              >
                {isPast ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : `0${idx + 1}`}
              </span>
              <span>{STEP_META[typedKey].shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Form body */}
      <div className="p-6 sm:p-8 animate-fade-up" key={activeStep}>
        <div className="mb-6">
          <p className="text-xs font-mono tabular-nums text-[#647a75] dark:text-[#859e98]">
            Step {stepIndex + 1} of {STEP_ORDER.length}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#112220] dark:text-[#edf4f2]">
            {currentMeta.label}
          </h2>
          <p className="mt-1.5 text-sm text-[#455a56] dark:text-[#a7bdb8]">
            {currentMeta.description}
          </p>
        </div>

        {activeStep === 'identity' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className={labelBase}>
                Full legal name <span className="text-[#b91c1c] dark:text-[#fca5a5]">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                value={draft.fullName}
                onChange={(e) => onUpdateDraft({ fullName: e.target.value })}
                placeholder="As it appears on your photo ID"
                className={inputBase}
              />
              {fieldErrors.fullName && <p className={errorBase}>{fieldErrors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="preferredName" className={labelBase}>
                Preferred name
              </label>
              <input
                id="preferredName"
                type="text"
                value={draft.preferredName}
                onChange={(e) => onUpdateDraft({ preferredName: e.target.value })}
                placeholder="What should we call you?"
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="dateOfBirth" className={labelBase}>
                Date of birth <span className="text-[#b91c1c] dark:text-[#fca5a5]">*</span>
              </label>
              <input
                id="dateOfBirth"
                type="date"
                value={draft.dateOfBirth}
                onChange={(e) => onUpdateDraft({ dateOfBirth: e.target.value })}
                className={`${inputBase} tabular-nums`}
              />
              {fieldErrors.dateOfBirth && <p className={errorBase}>{fieldErrors.dateOfBirth}</p>}
            </div>

            <div>
              <label htmlFor="sexAssigned" className={labelBase}>
                Sex assigned at birth
              </label>
              <select
                id="sexAssigned"
                value={draft.sexAssigned}
                onChange={(e) => onUpdateDraft({ sexAssigned: e.target.value })}
                className={inputBase}
              >
                <option value="">Prefer to select</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Intersex">Intersex</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label htmlFor="preferredLanguage" className={labelBase}>
                Preferred language
              </label>
              <select
                id="preferredLanguage"
                value={draft.preferredLanguage}
                onChange={(e) => onUpdateDraft({ preferredLanguage: e.target.value })}
                className={inputBase}
              >
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="Mandarin">Mandarin</option>
                <option value="Hindi">Hindi</option>
                <option value="Arabic">Arabic</option>
                <option value="French">French</option>
                <option value="Other (request interpreter)">Other (request interpreter)</option>
              </select>
            </div>
          </div>
        )}

        {activeStep === 'contact' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="phone" className={labelBase}>
                Mobile phone <span className="text-[#b91c1c] dark:text-[#fca5a5]">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={draft.phone}
                onChange={(e) => onUpdateDraft({ phone: e.target.value })}
                placeholder="(555) 234-5678"
                className={`${inputBase} tabular-nums`}
              />
              {fieldErrors.phone && <p className={errorBase}>{fieldErrors.phone}</p>}
            </div>

            <div>
              <label htmlFor="email" className={labelBase}>
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={draft.email}
                onChange={(e) => onUpdateDraft({ email: e.target.value })}
                placeholder="you@example.com"
                className={inputBase}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className={labelBase}>
                Home address
              </label>
              <input
                id="address"
                type="text"
                autoComplete="street-address"
                value={draft.address}
                onChange={(e) => onUpdateDraft({ address: e.target.value })}
                placeholder="Street, apartment, city, state, ZIP"
                className={inputBase}
              />
            </div>

            <div className="sm:col-span-2 pt-4 mt-1 border-t border-[#e7eeec] dark:border-[#1e2d2a]">
              <h3 className="text-sm font-semibold text-[#112220] dark:text-[#edf4f2]">
                Emergency contact
              </h3>
              <p className="text-xs text-[#647a75] dark:text-[#859e98] mt-0.5">
                Someone we may reach only in case of an urgent medical situation.
              </p>
            </div>

            <div>
              <label htmlFor="emergencyContactName" className={labelBase}>
                Contact full name
              </label>
              <input
                id="emergencyContactName"
                type="text"
                value={draft.emergencyContactName}
                onChange={(e) => onUpdateDraft({ emergencyContactName: e.target.value })}
                placeholder="Full name"
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="emergencyContactRelation" className={labelBase}>
                Relationship
              </label>
              <input
                id="emergencyContactRelation"
                type="text"
                value={draft.emergencyContactRelation}
                onChange={(e) => onUpdateDraft({ emergencyContactRelation: e.target.value })}
                placeholder="Spouse, parent, sibling, friend"
                className={inputBase}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="emergencyContactPhone" className={labelBase}>
                Emergency phone number
              </label>
              <input
                id="emergencyContactPhone"
                type="tel"
                value={draft.emergencyContactPhone}
                onChange={(e) => onUpdateDraft({ emergencyContactPhone: e.target.value })}
                placeholder="(555) 987-6543"
                className={`${inputBase} tabular-nums`}
              />
            </div>
          </div>
        )}

        {activeStep === 'visit' && (
          <div className="space-y-5">
            <div>
              <label htmlFor="reasonForVisit" className={labelBase}>
                Main reason for your visit <span className="text-[#b91c1c] dark:text-[#fca5a5]">*</span>
              </label>
              <input
                id="reasonForVisit"
                type="text"
                value={draft.reasonForVisit}
                onChange={(e) => onUpdateDraft({ reasonForVisit: e.target.value })}
                placeholder="For example: annual check-up, persistent cough, ankle sprain"
                className={inputBase}
              />
              {fieldErrors.reasonForVisit && <p className={errorBase}>{fieldErrors.reasonForVisit}</p>}
            </div>

            <div>
              <label htmlFor="symptoms" className={labelBase}>
                Describe your symptoms or questions
              </label>
              <textarea
                id="symptoms"
                rows={3}
                value={draft.symptoms}
                onChange={(e) => onUpdateDraft({ symptoms: e.target.value })}
                placeholder="Share anything that helps our care team prepare for you."
                className={`${inputBase} resize-y`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="symptomDuration" className={labelBase}>
                  How long has this been going on?
                </label>
                <input
                  id="symptomDuration"
                  type="text"
                  value={draft.symptomDuration}
                  onChange={(e) => onUpdateDraft({ symptomDuration: e.target.value })}
                  placeholder="e.g., 3 days, 2 weeks, routine"
                  className={inputBase}
                />
              </div>

              <div>
                <label htmlFor="visitPreference" className={labelBase}>
                  Preferred appointment time
                </label>
                <select
                  id="visitPreference"
                  value={draft.visitPreference}
                  onChange={(e) => onUpdateDraft({ visitPreference: e.target.value })}
                  className={inputBase}
                >
                  <option value="First available">First available</option>
                  <option value="Morning (8:00 AM – 11:30 AM)">Morning (8:00 AM – 11:30 AM)</option>
                  <option value="Midday (11:30 AM – 2:30 PM)">Midday (11:30 AM – 2:30 PM)</option>
                  <option value="Afternoon (2:30 PM – 5:30 PM)">Afternoon (2:30 PM – 5:30 PM)</option>
                  <option value="Telehealth video visit">Telehealth video visit</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="painLevel" className="text-sm font-medium text-[#112220] dark:text-[#edf4f2]">
                  Current pain level
                </label>
                <span className="font-mono text-sm tabular-nums text-[#0f766e] dark:text-[#2dd4bf]">
                  {draft.painLevel} / 10
                </span>
              </div>
              <div className="grid grid-cols-11 gap-1" role="group" aria-label="Pain level scale from 0 to 10">
                {Array.from({ length: 11 }, (_, n) => {
                  const selected = draft.painLevel === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onUpdateDraft({ painLevel: n })}
                      className={`min-h-[40px] rounded-md text-xs font-mono tabular-nums font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0f766e] text-white border-[#0f766e] dark:bg-[#2dd4bf] dark:text-[#042f2e] dark:border-[#2dd4bf]'
                          : 'bg-[#f6f8f7] dark:bg-[#16221f] text-[#455a56] dark:text-[#a7bdb8] border-[#dce4e1] dark:border-[#243632] hover:border-[#0f766e] dark:hover:border-[#2dd4bf]'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 flex justify-between text-xs text-[#647a75] dark:text-[#859e98]">
                <span>No pain</span>
                <span>Moderate</span>
                <span>Severe</span>
              </div>
            </div>
          </div>
        )}

        {activeStep === 'medical' && (
          <div className="space-y-5">
            <div>
              <label htmlFor="allergies" className={labelBase}>
                Allergies (medications, foods, latex)
              </label>
              <input
                id="allergies"
                type="text"
                value={draft.allergies}
                onChange={(e) => onUpdateDraft({ allergies: e.target.value })}
                placeholder="Write 'No known allergies' if none"
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="currentMedications" className={labelBase}>
                Current medications & supplements
              </label>
              <textarea
                id="currentMedications"
                rows={3}
                value={draft.currentMedications}
                onChange={(e) => onUpdateDraft({ currentMedications: e.target.value })}
                placeholder="Include prescriptions, over-the-counter medicines, or write 'None'"
                className={`${inputBase} resize-y`}
              />
            </div>

            <div>
              <label htmlFor="medicalConditions" className={labelBase}>
                Existing medical conditions
              </label>
              <textarea
                id="medicalConditions"
                rows={2}
                value={draft.medicalConditions}
                onChange={(e) => onUpdateDraft({ medicalConditions: e.target.value })}
                placeholder="e.g., asthma, diabetes, hypertension, or write 'None'"
                className={`${inputBase} resize-y`}
              />
            </div>

            <div>
              <label htmlFor="accessibilityNeeds" className={labelBase}>
                Accessibility or comfort accommodations
              </label>
              <input
                id="accessibilityNeeds"
                type="text"
                value={draft.accessibilityNeeds}
                onChange={(e) => onUpdateDraft({ accessibilityNeeds: e.target.value })}
                placeholder="Wheelchair access, quiet room, sign language interpreter, large-print forms"
                className={inputBase}
              />
            </div>
          </div>
        )}

        {activeStep === 'insurance' && (
          <div className="space-y-6">
            <div>
              <span className={labelBase}>How do you plan to cover this visit?</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => onUpdateDraft({ insuranceType: 'insured' })}
                  className={`min-h-[56px] p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                    draft.insuranceType === 'insured'
                      ? 'border-[#0f766e] dark:border-[#2dd4bf] bg-[#eef7f6] dark:bg-[#132926]'
                      : 'border-[#dce4e1] dark:border-[#243632] bg-[#f9fbfa] dark:bg-[#0e1615] hover:border-[#0f766e]/50'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#112220] dark:text-[#edf4f2]">Health insurance</p>
                  <p className="text-xs text-[#647a75] dark:text-[#859e98] mt-0.5">PPO, HMO, Medicare, or Medicaid</p>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateDraft({ insuranceType: 'self-pay' })}
                  className={`min-h-[56px] p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                    draft.insuranceType === 'self-pay'
                      ? 'border-[#0f766e] dark:border-[#2dd4bf] bg-[#eef7f6] dark:bg-[#132926]'
                      : 'border-[#dce4e1] dark:border-[#243632] bg-[#f9fbfa] dark:bg-[#0e1615] hover:border-[#0f766e]/50'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#112220] dark:text-[#edf4f2]">Self-pay</p>
                  <p className="text-xs text-[#647a75] dark:text-[#859e98] mt-0.5">Transparent upfront clinic rates</p>
                </button>
              </div>
            </div>

            {draft.insuranceType === 'insured' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="insuranceProvider" className={labelBase}>
                    Insurance provider
                  </label>
                  <input
                    id="insuranceProvider"
                    type="text"
                    value={draft.insuranceProvider}
                    onChange={(e) => onUpdateDraft({ insuranceProvider: e.target.value })}
                    placeholder="e.g., BlueCross, Aetna, UnitedHealthcare"
                    className={inputBase}
                  />
                </div>
                <div>
                  <label htmlFor="policyNumber" className={labelBase}>
                    Member / Policy ID
                  </label>
                  <input
                    id="policyNumber"
                    type="text"
                    value={draft.policyNumber}
                    onChange={(e) => onUpdateDraft({ policyNumber: e.target.value })}
                    placeholder="Found on the front of your card"
                    className={`${inputBase} font-mono text-sm`}
                  />
                </div>
                <div>
                  <label htmlFor="groupNumber" className={labelBase}>
                    Group number
                  </label>
                  <input
                    id="groupNumber"
                    type="text"
                    value={draft.groupNumber}
                    onChange={(e) => onUpdateDraft({ groupNumber: e.target.value })}
                    placeholder="Optional"
                    className={`${inputBase} font-mono text-sm`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="subscriberName" className={labelBase}>
                    Primary subscriber name
                  </label>
                  <input
                    id="subscriberName"
                    type="text"
                    value={draft.subscriberName}
                    onChange={(e) => onUpdateDraft({ subscriberName: e.target.value })}
                    placeholder="If different from patient"
                    className={inputBase}
                  />
                </div>
              </div>
            )}

            <div className="pt-5 border-t border-[#e7eeec] dark:border-[#1e2d2a] space-y-4">
              <h3 className="text-sm font-semibold text-[#112220] dark:text-[#edf4f2]">
                Consent & privacy acknowledgments
              </h3>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.consentToTreat}
                  onChange={(e) => onUpdateDraft({ consentToTreat: e.target.checked })}
                  className="mt-1 h-5 w-5 rounded border-[#cfd9d6] accent-[#0f766e] dark:accent-[#2dd4bf] shrink-0 cursor-pointer"
                />
                <span className="text-sm text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
                  I confirm the registration information provided is accurate to the best of my knowledge and I consent to routine intake assessment. <span className="text-[#b91c1c] dark:text-[#fca5a5]">*</span>
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.consentToPrivacy}
                  onChange={(e) => onUpdateDraft({ consentToPrivacy: e.target.checked })}
                  className="mt-1 h-5 w-5 rounded border-[#cfd9d6] accent-[#0f766e] dark:accent-[#2dd4bf] shrink-0 cursor-pointer"
                />
                <span className="text-sm text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
                  I acknowledge the Notice of Privacy Practices and understand that drafts submitted in this browser demo are saved locally on this device. <span className="text-[#b91c1c] dark:text-[#fca5a5]">*</span>
                </span>
              </label>
              {fieldErrors.consentToTreat && <p className={errorBase}>{fieldErrors.consentToTreat}</p>}
            </div>
          </div>
        )}

        {/* Navigation footer */}
        <div className="mt-8 pt-5 border-t border-[#e7eeec] dark:border-[#1e2d2a] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            disabled={stepIndex === 0}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-[#d6dfdc] dark:border-[#243632] text-sm font-medium text-[#112220] dark:text-[#edf4f2] inline-flex items-center gap-2 hover:bg-[#f2f6f5] dark:hover:bg-[#192724] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Previous
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={submitting}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>
              {stepIndex === STEP_ORDER.length - 1
                ? submitting
                  ? 'Submitting...'
                  : 'Submit registration'
                : 'Continue'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
