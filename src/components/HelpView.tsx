import type { TextSizeOption } from '../types/patient';

interface HelpViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  textSize: TextSizeOption;
  onChangeTextSize: (size: TextSizeOption) => void;
}

const FAQS = [
  {
    q: 'How does the Guided Registration Agent work?',
    a: 'You can type naturally—or use voice dictation—to share your name, date of birth, contact details, symptoms, and coverage. As you chat, the assistant updates your registration summary on the right so you never have to repeat yourself.',
  },
  {
    q: 'Can I still use a traditional form instead of chatting?',
    a: 'Yes. Switch to the Classic Form tab at any time to complete or edit your details step by step. Both modes share the same draft automatically.',
  },
  {
    q: 'Is my registration advice a medical diagnosis?',
    a: 'No. Department suggestions and urgency labels are intake routing assistance only and never replace evaluation by a licensed clinician. For severe chest pain, trouble breathing, or life-threatening emergencies, call 911 immediately.',
  },
  {
    q: 'Where is my information stored?',
    a: 'Your draft and submitted check-in passes are stored locally in this browser on your device so you can return to them anytime. Clearing browser data removes saved records.',
  },
];

export function HelpView({
  theme,
  onToggleTheme,
  textSize,
  onChangeTextSize,
}: HelpViewProps) {
  return (
    <section className="max-w-3xl mx-auto py-8 sm:py-10 space-y-10 animate-fade-up">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#112220] dark:text-[#edf4f2]">
          Patient help & accessibility
        </h1>
        <p className="mt-2 text-[15px] text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
          Adjust display comfort settings for easier reading, or find answers about completing your visit registration.
        </p>
      </div>

      {/* Reading & display preferences */}
      <div className="bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl p-6 space-y-6">
        <h2 className="font-display text-xl font-semibold text-[#112220] dark:text-[#edf4f2]">
          Display & reading comfort
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e7eeec] dark:border-[#1e2d2a]">
          <div>
            <p className="text-sm font-medium text-[#112220] dark:text-[#edf4f2]">
              Appearance theme
            </p>
            <p className="text-xs text-[#647a75] dark:text-[#859e98] mt-0.5">
              Choose bright mineral daylight or calm low-glare dark mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#d6dfdc] dark:border-[#243632] bg-[#f6f8f7] dark:bg-[#182522] text-sm font-medium text-[#112220] dark:text-[#edf4f2] hover:bg-[#edf2f0] dark:hover:bg-[#1d2d2a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Currently {theme === 'dark' ? 'Dark' : 'Light'} — Switch
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#112220] dark:text-[#edf4f2]">
              Text size
            </p>
            <p className="text-xs text-[#647a75] dark:text-[#859e98] mt-0.5">
              Increase reading size across all forms, messages, and passes.
            </p>
          </div>

          <div
            role="group"
            aria-label="Text size options"
            className="inline-flex items-center gap-1 p-1 bg-[#edf2f0] dark:bg-[#0e1615] rounded-lg"
          >
            {(
              [
                { id: 'standard', label: 'Standard' },
                { id: 'large', label: 'Large' },
                { id: 'xlarge', label: 'Extra large' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTextSize(opt.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  textSize === opt.id
                    ? 'bg-white dark:bg-[#182522] text-[#0f766e] dark:text-[#2dd4bf] shadow-sm'
                    : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* FAQ list */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#112220] dark:text-[#edf4f2]">
          Frequently asked questions
        </h2>
        <div className="divide-y divide-[#dce4e1] dark:divide-[#20302d] border-y border-[#dce4e1] dark:border-[#20302d]">
          {FAQS.map((faq) => (
            <div key={faq.q} className="py-5">
              <h3 className="text-base font-semibold text-[#112220] dark:text-[#edf4f2]">
                {faq.q}
              </h3>
              <p className="mt-2 text-sm text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Urgent notice */}
      <div className="p-6 rounded-xl border border-[#fecaca] dark:border-[#7f1d1d] bg-[#fef2f2] dark:bg-[#2a1212] text-[#991b1b] dark:text-[#fecaca]">
        <h2 className="text-base font-semibold">Need immediate emergency care?</h2>
        <p className="mt-1.5 text-sm leading-relaxed">
          If you are having chest pain, severe difficulty breathing, sudden weakness or slurred speech, uncontrolled bleeding, or any life-threatening emergency, do not wait to complete online registration. Call <strong className="font-mono">911</strong> or visit the nearest emergency department right away.
        </p>
      </div>
    </section>
  );
}
