import { useState } from 'react';
import { Lock } from 'lucide-react';
import { HeaderAuditor } from './workbench/HeaderAuditor';
import { HashJwtInspector } from './workbench/HashJwtInspector';
import { CidrPlanner } from './workbench/CidrPlanner';
import { ReadinessChecklist } from './workbench/ReadinessChecklist';

type ToolTab = 'headers' | 'crypto' | 'cidr' | 'checklist';

const TABS: { id: ToolTab; label: string }[] = [
  { id: 'headers', label: 'Header Auditor' },
  { id: 'crypto', label: 'Hash & JWT' },
  { id: 'cidr', label: 'CIDR Planner' },
  { id: 'checklist', label: 'Hardening Checklist' },
];

export function SecurityWorkbench() {
  const [activeTab, setActiveTab] = useState<ToolTab>('headers');

  return (
    <section
      id="tools"
      aria-labelledby="tools-heading"
      className="border-b border-[#1D2C23] bg-[#0A100D] py-20 text-[#E6F2EA] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2
              id="tools-heading"
              className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#E6F2EA]"
            >
              Local security workbench
            </h2>
            <p className="mt-4 text-base leading-[1.65] text-[#B6C9BC]">
              Quick tools I keep open while practicing labs: audit HTTP headers, inspect JWT claims, compute SHA digests, calculate IPv4 subnets, and track hardening steps.
            </p>
          </div>

          <p className="inline-flex items-center gap-2 font-mono text-xs font-medium text-[#4ADE80] whitespace-nowrap shrink-0">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            100% browser-local · Zero uploads
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Security workbench tools"
          className="mt-10 flex gap-1 overflow-x-auto rounded-lg border border-[#1D2C23] bg-[#070B09] p-1"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                id={`tab-${tab.id}`}
                aria-selected={active}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] flex-1 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'bg-[#22C55E] font-semibold text-[#041108]'
                    : 'text-[#9DB4A5] hover:bg-[#111A15] hover:text-[#E6F2EA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className="mt-6 rounded-lg border border-[#1D2C23] bg-[#0D1410] p-6 sm:p-8"
        >
          {activeTab === 'headers' && <HeaderAuditor />}
          {activeTab === 'crypto' && <HashJwtInspector />}
          {activeTab === 'cidr' && <CidrPlanner />}
          {activeTab === 'checklist' && <ReadinessChecklist />}
        </div>
      </div>
    </section>
  );
}
