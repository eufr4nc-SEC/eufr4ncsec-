import { useEffect, useMemo, useState } from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import { CHECKLIST_ITEMS, type ChecklistItem } from '../../data/siteData';

const STORAGE_KEY = 'eufr4ncsec_readiness_checklist_v1';

type CategoryFilter = 'All' | ChecklistItem['category'];

function loadInitialState(): Record<string, boolean> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved) as Record<string, boolean>;
    }
  } catch {
    // Ignore storage read errors
  }
  const initial: Record<string, boolean> = {};
  for (const item of CHECKLIST_ITEMS) {
    initial[item.id] = item.defaultDone;
  }
  return initial;
}

export function ReadinessChecklist() {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(loadInitialState);
  const [filter, setFilter] = useState<CategoryFilter>('All');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage write errors
    }
  }, [checkedMap]);

  const filteredItems = useMemo(() => {
    if (filter === 'All') return CHECKLIST_ITEMS;
    return CHECKLIST_ITEMS.filter((item) => item.category === filter);
  }, [filter]);

  const completedCount = CHECKLIST_ITEMS.filter((item) => checkedMap[item.id]).length;
  const pct = Math.round((completedCount / CHECKLIST_ITEMS.length) * 100);

  const handleToggle = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReset = () => {
    const defaults: Record<string, boolean> = {};
    for (const item of CHECKLIST_ITEMS) {
      defaults[item.id] = item.defaultDone;
    }
    setCheckedMap(defaults);
  };

  const handleExport = () => {
    const lines = [
      '# eufr4ncsec.com — Hardening Checklist',
      `Exported: ${new Date().toISOString().slice(0, 10)}`,
      `Completed: ${completedCount} / ${CHECKLIST_ITEMS.length} (${pct}%)`,
      '',
    ];
    for (const item of CHECKLIST_ITEMS) {
      const box = checkedMap[item.id] ? '[x]' : '[ ]';
      lines.push(`- ${box} **${item.title}** (${item.category} · ${item.priority})`);
      lines.push(`  ${item.detail}`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eufr4ncsec-hardening-checklist.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-md border border-[#1D2C23] bg-[#070B09] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs text-[#8EA696]">
            Progress saved automatically in local browser storage
          </p>
          <p className="mt-1 font-display text-xl font-bold text-[#E6F2EA] tabular-nums">
            {completedCount} of {CHECKLIST_ITEMS.length} controls verified ({pct}%)
          </p>
          <div className="mt-3 h-2 w-full max-w-sm overflow-hidden rounded-full bg-[#16221B]">
            <div
              className="h-full bg-[#22C55E] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#041108] whitespace-nowrap transition-colors hover:bg-[#4ADE80]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Markdown
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#1D2C23] px-3.5 py-2 text-xs font-medium text-[#B6C9BC] whitespace-nowrap transition-colors hover:border-[#4ADE80] hover:text-[#E6F2EA]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="flex w-fit flex-wrap items-center gap-1 rounded-md border border-[#1D2C23] bg-[#070B09] p-1">
        {(['All', 'Identity', 'Cloud', 'Network', 'Application'] as CategoryFilter[]).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                filter === cat
                  ? 'bg-[#22C55E] font-semibold text-[#041108]'
                  : 'text-[#B6C9BC] hover:text-[#E6F2EA]'
              }`}
            >
              {cat}
            </button>
          )
        )}
      </div>

      <ul className="divide-y divide-[#16221B] overflow-hidden rounded-md border border-[#1D2C23] bg-[#070B09]">
        {filteredItems.map((item) => {
          const isDone = Boolean(checkedMap[item.id]);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => handleToggle(item.id)}
                className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-[#0D1410]"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    isDone
                      ? 'border-[#22C55E] bg-[#22C55E] text-[#041108]'
                      : 'border-[#3B5244] bg-transparent'
                  }`}
                >
                  {isDone && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className={`text-sm font-medium ${
                        isDone ? 'text-[#8EA696] line-through' : 'text-[#E6F2EA]'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="font-mono text-xs text-[#8EA696] whitespace-nowrap">
                      {item.category} · {item.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#8EA696]">
                    {item.detail}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
