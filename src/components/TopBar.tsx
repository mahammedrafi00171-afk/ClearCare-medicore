import { Moon, Sun } from 'lucide-react';
import type { ActivePage } from '../types/patient';

interface TopBarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  recordCount: number;
}

const NAV_ITEMS: Array<{ id: ActivePage; label: string }> = [
  { id: 'register', label: 'Register' },
  { id: 'pass', label: 'Check-In Pass' },
  { id: 'records', label: 'Records' },
  { id: 'help', label: 'Help' },
];

export function TopBar({
  activePage,
  onNavigate,
  theme,
  onToggleTheme,
  recordCount,
}: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-[#f6f8f7]/95 dark:bg-[#0b1211]/95 backdrop-blur-md border-b border-[#e2e8e6] dark:border-[#1e2d2a]">
      <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="font-display text-xl font-semibold tracking-tight text-[#112220] dark:text-[#edf4f2] whitespace-nowrap shrink-0 cursor-pointer focus-visible:rounded-md"
        >
          ClearCare
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            const label =
              item.id === 'records' && recordCount > 0
                ? `${item.label} (${recordCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0f766e] dark:text-[#2dd4bf]'
                    : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#0f766e] dark:bg-[#2dd4bf]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-sm font-medium rounded-lg border border-[#d6dfdc] dark:border-[#243632] bg-white dark:bg-[#121c1a] text-[#112220] dark:text-[#edf4f2] hover:bg-[#edf2f0] dark:hover:bg-[#192724] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-[#fbbf24]" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#0f766e]" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
