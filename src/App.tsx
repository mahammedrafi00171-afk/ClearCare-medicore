import { useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, MessageSquare, ScanLine } from 'lucide-react';
import type {
  ActivePage,
  AgentChatResponse,
  ChatMessage,
  IntakeStepKey,
  IntakeSummary,
  PatientDraft,
  PatientRecord,
  TextSizeOption,
  TriageAssessment,
  WorkspaceMode,
} from './types/patient';
import { EMPTY_DRAFT } from './types/patient';
import {
  buildDeterministicTriage,
  calculateCompletion,
  createSampleDraft,
  generateConfirmationCode,
  HERO_IMAGE_URL,
  loadSavedRecords,
  saveRecordsToStorage,
  STORAGE_KEYS,
} from './utils/intake';
import { TopBar } from './components/TopBar';
import { AgentChatPanel } from './components/AgentChatPanel';
import { ClassicFormWizard } from './components/ClassicFormWizard';
import { DocumentScannerPanel } from './components/DocumentScannerPanel';
import { IntakeSummarySidebar } from './components/IntakeSummarySidebar';
import { CheckInPassView } from './components/CheckInPassView';
import { RecordsView } from './components/RecordsView';
import { HelpView } from './components/HelpView';

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  role: 'assistant',
  text: "Welcome to ClearCare. I can help you register smoothly in just a couple of minutes. Whenever you're ready, tell me your full name, date of birth, and what brings you in today.",
  timestamp: new Date().toISOString(),
};

const INITIAL_QUICK_REPLIES = [
  'Annual check-up',
  'Persistent cough for 5 days',
  'Refill a prescription',
  'Sprained ankle today',
];

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [textSize, setTextSize] = useState<TextSizeOption>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.textSize);
      if (saved === 'large' || saved === 'xlarge') return saved;
      return 'standard';
    } catch {
      return 'standard';
    }
  });

  const [activePage, setActivePage] = useState<ActivePage>('register');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('agent');
  const [formStep, setFormStep] = useState<Exclude<IntakeStepKey, 'review'>>('identity');
  const [heroImgFallback, setHeroImgFallback] = useState(false);

  const [draft, setDraft] = useState<PatientDraft>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.draft);
      if (raw) {
        return { ...EMPTY_DRAFT, ...(JSON.parse(raw) as Partial<PatientDraft>) };
      }
    } catch {
      // Fallback to empty draft
    }
    return EMPTY_DRAFT;
  });

  const [aiTriage, setAiTriage] = useState<TriageAssessment | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.triage);
      return raw ? (JSON.parse(raw) as TriageAssessment) : null;
    } catch {
      return null;
    }
  });

  const [records, setRecords] = useState<PatientRecord[]>(() => loadSavedRecords());
  const [activePass, setActivePass] = useState<PatientRecord | null>(() => {
    const saved = loadSavedRecords();
    return saved.length > 0 ? saved[0] : null;
  });

  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [quickReplies, setQuickReplies] = useState<string[]>(INITIAL_QUICK_REPLIES);
  const [chatLoading, setChatLoading] = useState(false);
  const lastUserMessageRef = useRef<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof PatientDraft, string>>>({});
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (textSize === 'standard') {
      delete root.dataset.textSize;
    } else {
      root.dataset.textSize = textSize;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.textSize, textSize);
    } catch {
      // Ignore storage errors
    }
  }, [textSize]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }
  }, [draft]);

  useEffect(() => {
    try {
      if (aiTriage) {
        localStorage.setItem(STORAGE_KEYS.triage, JSON.stringify(aiTriage));
      } else {
        localStorage.removeItem(STORAGE_KEYS.triage);
      }
    } catch {
      // Ignore storage errors
    }
  }, [aiTriage]);

  const effectiveTriage = useMemo(
    () => aiTriage || buildDeterministicTriage(draft),
    [aiTriage, draft]
  );

  const handleUpdateDraft = (patch: Partial<PatientDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setSubmitError(null);
    if (Object.keys(patch).length > 0) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        for (const k of Object.keys(patch)) {
          delete next[k as keyof PatientDraft];
        }
        return next;
      });
    }
    if (patch.reasonForVisit !== undefined || patch.symptoms !== undefined || patch.painLevel !== undefined) {
      setAiTriage(null);
    }
  };

  const scrollToWorkspace = (mode: WorkspaceMode) => {
    setWorkspaceMode(mode);
    setActivePage('register');
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleSendMessage = async (text: string) => {
    lastUserMessageRef.current = text;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatLoading(true);
    setQuickReplies([]);

    try {
      const response = await fetch('/api/intake/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          currentDraft: draft,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to reach the registration assistant.');
      }

      const result = data as AgentChatResponse;
      const extracted = result.extractedFields || {};
      const extractedKeys = Object.keys(extracted).filter((k) => {
        const val = extracted[k as keyof PatientDraft];
        return val !== undefined && val !== '';
      });

      if (extractedKeys.length > 0) {
        setDraft((prev) => ({ ...prev, ...extracted }));
        setSubmitError(null);
      }

      if (result.triageAssessment) {
        setAiTriage(result.triageAssessment);
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: result.reply,
        timestamp: new Date().toISOString(),
        extractedKeys,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setQuickReplies(result.suggestedQuickReplies || []);

      if (result.nextStep && result.nextStep !== 'review') {
        setFormStep(result.nextStep);
      }
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to reach the registration assistant right now. Please try again or switch to the Classic Form.',
        timestamp: new Date().toISOString(),
        error: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleRetryLast = () => {
    if (lastUserMessageRef.current && !chatLoading) {
      handleSendMessage(lastUserMessageRef.current);
    }
  };

  const handleEditStep = (step: Exclude<IntakeStepKey, 'review'>) => {
    setFormStep(step);
    scrollToWorkspace('form');
  };

  const handleLoadSample = () => {
    const sample = createSampleDraft();
    setDraft(sample);
    setAiTriage(null);
    setFieldErrors({});
    setSubmitError(null);
    setFormStep('identity');
    setMessages((prev) => [
      ...prev,
      {
        id: `sample-${Date.now()}`,
        role: 'assistant',
        text: "I've loaded a sample walkthrough patient (Maya Patel) so you can preview the full registration flow, triage routing, and printable check-in pass. You can edit any detail or submit when ready.",
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleResetDraft = () => {
    setDraft(EMPTY_DRAFT);
    setAiTriage(null);
    setFieldErrors({});
    setSubmitError(null);
    setFormStep('identity');
    setMessages([
      {
        ...INITIAL_ASSISTANT_MESSAGE,
        id: `welcome-${Date.now()}`,
        timestamp: new Date().toISOString(),
      },
    ]);
    setQuickReplies(INITIAL_QUICK_REPLIES);
  };

  const validateBeforeSubmit = (): boolean => {
    const errors: Partial<Record<keyof PatientDraft, string>> = {};
    let firstStep: Exclude<IntakeStepKey, 'review'> | null = null;

    if (draft.fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full legal name.';
      firstStep = firstStep || 'identity';
    }
    if (!draft.dateOfBirth) {
      errors.dateOfBirth = 'Please enter your date of birth.';
      firstStep = firstStep || 'identity';
    }
    if (draft.phone.trim().length < 7) {
      errors.phone = 'Please provide a contact phone number.';
      firstStep = firstStep || 'contact';
    }
    if (draft.reasonForVisit.trim().length < 3) {
      errors.reasonForVisit = 'Please describe the main reason for your visit.';
      firstStep = firstStep || 'visit';
    }
    if (!draft.consentToTreat || !draft.consentToPrivacy) {
      errors.consentToTreat = 'Please check both consent acknowledgments before submitting.';
      firstStep = firstStep || 'insurance';
    }

    setFieldErrors(errors);
    if (firstStep) {
      setFormStep(firstStep);
      setWorkspaceMode('form');
      setSubmitError('Please review the highlighted required fields before submitting.');
      setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
      return false;
    }
    return true;
  };

  const handleSubmitRegistration = async () => {
    if (submitting) return;
    setSubmitError(null);

    const completion = calculateCompletion(draft);
    if (completion.missingEssential.length > 0 || !validateBeforeSubmit()) {
      return;
    }

    setSubmitting(true);
    let summary: IntakeSummary | null = null;
    try {
      const response = await fetch('/api/intake/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient: draft, triage: effectiveTriage }),
      });
      if (response.ok) {
        summary = (await response.json()) as IntakeSummary;
      }
    } catch {
      // Allow registration submission to finish cleanly with built-in checklist copy
    }

    const newRecord: PatientRecord = {
      ...draft,
      id: `rec-${Date.now()}`,
      confirmationCode: generateConfirmationCode(),
      submittedAt: new Date().toISOString(),
      triage: effectiveTriage,
      summary,
      status: effectiveTriage.urgency === 'urgent' ? 'Awaiting Review' : 'Confirmed',
    };

    const nextRecords = [newRecord, ...records];
    setRecords(nextRecords);
    saveRecordsToStorage(nextRecords);
    setActivePass(newRecord);
    handleResetDraft();
    setSubmitting(false);
    setActivePage('pass');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPass = (record: PatientRecord) => {
    setActivePass(record);
    setActivePage('pass');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = (id: string) => {
    const nextRecords = records.filter((r) => r.id !== id);
    setRecords(nextRecords);
    saveRecordsToStorage(nextRecords);
    if (activePass?.id === id) {
      setActivePass(nextRecords[0] || null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8f7] dark:bg-[#0b1211] text-[#112220] dark:text-[#edf4f2]">
      {/* Skip link for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0f766e] focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      <TopBar
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        recordCount={records.length}
      />

      <main id="main-content" className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-24 md:pb-14">
        {activePage === 'register' && (
          <div className="space-y-10 pt-6 sm:pt-10">
            {/* Calm asymmetric editorial welcome split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-xs font-medium text-[#0f766e] dark:text-[#2dd4bf]">
                  Intelligent patient intake · Guided, accessible, and private
                </p>
                <h1 className="mt-3 font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-[#112220] dark:text-[#edf4f2]">
                  Patient registration, calm and effortless.
                </h1>
                <p className="mt-4 max-w-xl text-base text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
                  Register at your own pace by chatting naturally with our intake assistant, completing the step-by-step form, or scanning an insurance card or photo ID.
                </p>

                {/* Primary mode entry actions */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToWorkspace('agent')}
                    className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-4 h-4" aria-hidden="true" />
                    Chat with agent
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToWorkspace('form')}
                    className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#cfd9d6] dark:border-[#263834] bg-white dark:bg-[#121c1a] text-[#112220] dark:text-[#edf4f2] hover:bg-[#edf2f0] dark:hover:bg-[#192724] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ClipboardList className="w-4 h-4 text-[#0f766e] dark:text-[#2dd4bf]" aria-hidden="true" />
                    Step-by-step form
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToWorkspace('scan')}
                    className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#cfd9d6] dark:border-[#263834] bg-white dark:bg-[#121c1a] text-[#112220] dark:text-[#edf4f2] hover:bg-[#edf2f0] dark:hover:bg-[#192724] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ScanLine className="w-4 h-4 text-[#0f766e] dark:text-[#2dd4bf]" aria-hidden="true" />
                    Scan ID or card
                  </button>
                </div>

                {/* Inline reading comfort control */}
                <div className="mt-7 pt-5 border-t border-[#e2e8e6] dark:border-[#1e2d2a] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#647a75] dark:text-[#859e98]">
                  <span>Text size</span>
                  <div role="group" aria-label="Adjust reading text size" className="inline-flex items-center gap-1">
                    {(
                      [
                        { id: 'standard', label: 'A' },
                        { id: 'large', label: 'A+' },
                        { id: 'xlarge', label: 'A++' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTextSize(opt.id)}
                        aria-label={`Set text size to ${opt.id}`}
                        className={`min-h-[32px] min-w-[36px] px-2.5 rounded-md font-medium transition-colors cursor-pointer ${
                          textSize === opt.id
                            ? 'bg-[#e2ece9] dark:bg-[#1c2d29] text-[#0f766e] dark:text-[#2dd4bf]'
                            : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span>Average intake takes under 3 minutes</span>
                </div>
              </div>

              {/* Serene architectural clinic reception photo */}
              <div className="lg:col-span-5">
                <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-[#dce4e1] dark:border-[#20302d] bg-[#e2ece9] dark:bg-[#15221f]">
                  {!heroImgFallback ? (
                    <img
                      src={HERO_IMAGE_URL}
                      alt="Calm sunlit outpatient clinic reception lounge with pale oak wood and eucalyptus walls"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFallback(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#d9e8e3] via-[#edf3f1] to-[#c7ddd6] dark:from-[#122622] dark:to-[#0c1614]" />
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
                  <p className="absolute bottom-4 left-5 right-5 text-xs text-white/95 leading-relaxed">
                    Designed for calm arrivals — switch freely between light and dark modes or increase text size anytime.
                  </p>
                </div>
              </div>
            </section>

            {/* Registration workspace */}
            <section ref={workspaceRef} aria-label="Patient registration workspace" className="scroll-mt-20 space-y-5">
              {/* Segmented workspace mode bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e2e8e6] dark:border-[#1e2d2a] pb-4">
                <div
                  role="tablist"
                  aria-label="Registration input mode"
                  className="inline-flex items-center gap-1 p-1 bg-[#e8eeec] dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-lg w-fit"
                >
                  {(
                    [
                      { id: 'agent', label: 'Guided Agent' },
                      { id: 'form', label: 'Classic Form' },
                      { id: 'scan', label: 'Scan Document' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={workspaceMode === mode.id}
                      onClick={() => setWorkspaceMode(mode.id)}
                      className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        workspaceMode === mode.id
                          ? 'bg-white dark:bg-[#1c2c28] text-[#112220] dark:text-[#edf4f2] shadow-sm'
                          : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <p className="text-xs text-[#647a75] dark:text-[#859e98]">
                  Changes sync automatically across all three modes.
                </p>
              </div>

              {/* 2-column balanced workspace grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                <div className="lg:col-span-7 xl:col-span-8">
                  {workspaceMode === 'agent' && (
                    <AgentChatPanel
                      messages={messages}
                      quickReplies={quickReplies}
                      isLoading={chatLoading}
                      onSendMessage={handleSendMessage}
                      onRetryLast={handleRetryLast}
                      canRetry={Boolean(lastUserMessageRef.current)}
                    />
                  )}

                  {workspaceMode === 'form' && (
                    <ClassicFormWizard
                      draft={draft}
                      activeStep={formStep}
                      onChangeStep={setFormStep}
                      onUpdateDraft={handleUpdateDraft}
                      onSubmit={handleSubmitRegistration}
                      submitting={submitting}
                      fieldErrors={fieldErrors}
                    />
                  )}

                  {workspaceMode === 'scan' && (
                    <DocumentScannerPanel
                      onApplyFields={(patch) => {
                        handleUpdateDraft(patch);
                      }}
                    />
                  )}
                </div>

                <div className="lg:col-span-5 xl:col-span-4">
                  <IntakeSummarySidebar
                    draft={draft}
                    triage={effectiveTriage}
                    onEditStep={handleEditStep}
                    onSubmit={handleSubmitRegistration}
                    onLoadSample={handleLoadSample}
                    onReset={handleResetDraft}
                    submitting={submitting}
                    submitError={submitError}
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {activePage === 'pass' && (
          <CheckInPassView
            record={activePass}
            onStartNew={() => {
              setActivePage('register');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onViewRecords={() => {
              setActivePage('records');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activePage === 'records' && (
          <RecordsView
            records={records}
            onOpenPass={handleOpenPass}
            onDeleteRecord={handleDeleteRecord}
            onStartNew={() => {
              setActivePage('register');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activePage === 'help' && (
          <HelpView
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            textSize={textSize}
            onChangeTextSize={setTextSize}
          />
        )}
      </main>

      {/* Quiet footer */}
      <footer className="no-print border-t border-[#e2e8e6] dark:border-[#1e2d2a] py-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#647a75] dark:text-[#859e98]">
          <p>© {new Date().getFullYear()} ClearCare Patient Intake. Not a substitute for emergency medical care.</p>
          <p>For emergencies, call 911 immediately.</p>
        </div>
      </footer>

      {/* Mobile bottom nav (compact, single-line) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#f6f8f7]/95 dark:bg-[#0b1211]/95 backdrop-blur-md border-t border-[#e2e8e6] dark:border-[#1e2d2a] grid grid-cols-4"
      >
        {(
          [
            { id: 'register', label: 'Register' },
            { id: 'pass', label: 'Pass' },
            { id: 'records', label: 'Records' },
            { id: 'help', label: 'Help' },
          ] as const
        ).map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActivePage(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#0f766e] dark:text-[#2dd4bf] border-t-2 border-[#0f766e] dark:border-[#2dd4bf]'
                  : 'text-[#455a56] dark:text-[#a7bdb8]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
