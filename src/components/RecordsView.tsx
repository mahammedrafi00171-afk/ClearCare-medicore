import { useMemo, useState } from 'react';
import { Eye, Plus, Search, Trash2 } from 'lucide-react';
import type { PatientRecord, UrgencyLevel } from '../types/patient';
import { formatTimestamp, getUrgencyPresentation } from '../utils/intake';

interface RecordsViewProps {
  records: PatientRecord[];
  onOpenPass: (record: PatientRecord) => void;
  onDeleteRecord: (id: string) => void;
  onStartNew: () => void;
}

export function RecordsView({
  records,
  onOpenPass,
  onDeleteRecord,
  onStartNew,
}: RecordsViewProps) {
  const [query, setQuery] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | UrgencyLevel>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((rec) => {
      if (urgencyFilter !== 'all' && rec.triage.urgency !== urgencyFilter) return false;
      if (!q) return true;
      return (
        rec.fullName.toLowerCase().includes(q) ||
        rec.confirmationCode.toLowerCase().includes(q) ||
        rec.reasonForVisit.toLowerCase().includes(q) ||
        rec.triage.recommendedDepartment.toLowerCase().includes(q)
      );
    });
  }, [records, query, urgencyFilter]);

  return (
    <section className="py-8 sm:py-10 space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#112220] dark:text-[#edf4f2]">
            Saved registrations
          </h1>
          <p className="mt-1.5 text-sm text-[#455a56] dark:text-[#a7bdb8]">
            Completed check-in passes saved locally in this browser. Select any record to view or print the pass.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New registration
        </button>
      </div>

      {/* Filters toolbar */}
      {records.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-sm">
            <Search
              className="w-4 h-4 text-[#647a75] dark:text-[#859e98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="records-search" className="sr-only">
              Search saved registrations
            </label>
            <input
              id="records-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, code, or reason..."
              className="w-full min-h-[42px] pl-10 pr-4 rounded-lg border border-[#d6dfdc] dark:border-[#243632] bg-white dark:bg-[#121c1a] text-sm text-[#112220] dark:text-[#edf4f2] placeholder:text-[#7c928d] dark:placeholder:text-[#5d7570]"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by routing urgency"
            className="flex items-center gap-1 p-1 bg-[#e9efed] dark:bg-[#121c1a] rounded-lg border border-[#dce4e1] dark:border-[#20302d] overflow-x-auto"
          >
            {(['all', 'routine', 'priority', 'urgent'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setUrgencyFilter(level)}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${
                  urgencyFilter === level
                    ? 'bg-white dark:bg-[#1d2d2a] text-[#112220] dark:text-[#edf4f2] shadow-sm'
                    : 'text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2]'
                }`}
              >
                {level === 'all' ? 'All' : level}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Records table or empty state */}
      {records.length === 0 ? (
        <div className="bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl py-16 px-6 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#112220] dark:text-[#edf4f2]">
            No patient registrations saved yet
          </h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-[#455a56] dark:text-[#a7bdb8] leading-relaxed">
            Once you complete an intake using the Guided Agent, Classic Form, or Document Scanner, your check-in pass will appear here.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="mt-6 min-h-[44px] px-5 py-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold transition-colors cursor-pointer"
          >
            Start your first registration
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e7eeec] dark:border-[#1e2d2a] bg-[#f9fbfa] dark:bg-[#0f1716] text-xs font-medium text-[#647a75] dark:text-[#859e98]">
                  <th className="py-3.5 px-5 whitespace-nowrap">Code</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Patient</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Department</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Routing</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Submitted</th>
                  <th className="py-3.5 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f1] dark:divide-[#1a2724] text-sm">
                {filtered.map((rec) => {
                  const urgency = getUrgencyPresentation(rec.triage.urgency);
                  const isConfirming = confirmDeleteId === rec.id;

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-[#f6f8f7] dark:hover:bg-[#16221f] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs font-medium tabular-nums text-[#0f766e] dark:text-[#2dd4bf] whitespace-nowrap">
                        {rec.confirmationCode}
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#112220] dark:text-[#edf4f2] whitespace-nowrap">
                          {rec.fullName}
                        </p>
                        <p className="text-xs text-[#647a75] dark:text-[#859e98] truncate max-w-[220px]">
                          {rec.reasonForVisit || 'General visit'}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 text-[#455a56] dark:text-[#a7bdb8] whitespace-nowrap">
                        {rec.triage.recommendedDepartment}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-medium ${urgency.classes}`}
                        >
                          {urgency.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs tabular-nums text-[#647a75] dark:text-[#859e98] whitespace-nowrap">
                        {formatTimestamp(rec.submittedAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenPass(rec)}
                            className="min-h-[36px] px-3 py-1 rounded-md border border-[#d6dfdc] dark:border-[#243632] text-xs font-medium text-[#112220] dark:text-[#edf4f2] hover:bg-[#edf2f0] dark:hover:bg-[#1d2d2a] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            View pass
                          </button>

                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteRecord(rec.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="min-h-[36px] px-2.5 py-1 rounded-md bg-[#b91c1c] text-white text-xs font-medium cursor-pointer"
                              >
                                Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[36px] px-2.5 py-1 rounded-md text-xs text-[#647a75] dark:text-[#859e98] hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(rec.id)}
                              aria-label={`Delete registration for ${rec.fullName}`}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-[#647a75] dark:text-[#859e98] hover:text-[#b91c1c] dark:hover:text-[#fca5a5] hover:bg-[#fef2f2] dark:hover:bg-[#2a1212] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-[#647a75] dark:text-[#859e98]">
              No records match your current search or filter.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
