import { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, XCircle } from 'lucide-react';
import { HEADER_PRESETS } from '../../data/siteData';
import { auditSecurityHeaders, type HeaderCheckStatus } from '../../utils/security';

const STATUS_META: Record<
  HeaderCheckStatus,
  { label: string; colorClass: string }
> = {
  Pass: { label: 'Pass', colorClass: 'text-[#4ADE80]' },
  Warn: { label: 'Review', colorClass: 'text-[#FCD34D]' },
  Missing: { label: 'Missing', colorClass: 'text-[#FCA5A5]' },
};

export function HeaderAuditor() {
  const [rawHeaders, setRawHeaders] = useState(HEADER_PRESETS[1].raw);
  const [copiedFix, setCopiedFix] = useState(false);

  const result = useMemo(() => auditSecurityHeaders(rawHeaders), [rawHeaders]);

  const handleCopyFix = async () => {
    try {
      await navigator.clipboard.writeText(result.hardenedConfig);
      setCopiedFix(true);
      setTimeout(() => setCopiedFix(false), 1800);
    } catch {
      setCopiedFix(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-5">
        <div>
          <label
            htmlFor="headers-textarea"
            className="block text-sm font-medium text-[#E6F2EA]"
          >
            Raw HTTP response headers
          </label>
          <p className="mt-1 text-xs text-[#8EA696]">
            Paste output from <span className="font-mono text-[#4ADE80]">curl -sI https://target</span> or choose a preset.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {HEADER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setRawHeaders(preset.raw);
                setCopiedFix(false);
              }}
              className="rounded-md border border-[#1D2C23] bg-[#070B09] px-3 py-1.5 text-xs font-medium text-[#B6C9BC] whitespace-nowrap transition-colors hover:border-[#4ADE80] hover:text-[#E6F2EA]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <textarea
          id="headers-textarea"
          value={rawHeaders}
          onChange={(e) => {
            setRawHeaders(e.target.value);
            setCopiedFix(false);
          }}
          rows={11}
          spellCheck={false}
          className="w-full rounded-md border border-[#24372B] bg-[#070B09] p-4 font-mono text-xs leading-relaxed text-[#4ADE80] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
          placeholder="Strict-Transport-Security: max-age=63072000; includeSubDomains"
        />

        <div className="rounded-md border border-[#1D2C23] bg-[#070B09] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#E6F2EA]">
              Recommended patch headers
            </span>
            <button
              type="button"
              onClick={handleCopyFix}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#4ADE80] hover:text-[#86EFAC]"
            >
              {copiedFix ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy config
                </>
              )}
            </button>
          </div>
          <pre className="mt-3 overflow-x-auto font-mono text-[11px] leading-relaxed text-[#8EA696]">
            {result.hardenedConfig}
          </pre>
        </div>
      </div>

      <div className="space-y-6 lg:col-span-7">
        <div className="grid grid-cols-2 gap-4 rounded-md border border-[#1D2C23] bg-[#070B09] p-5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[#8EA696]">Posture grade</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#E6F2EA] tabular-nums">
              {result.grade}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8EA696]">Passed</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#4ADE80] tabular-nums">
              {result.passedCount}/{result.totalChecks}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8EA696]">Needs review</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#FCD34D] tabular-nums">
              {result.warnCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8EA696]">Missing</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#FCA5A5] tabular-nums">
              {result.missingCount}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-[#1D2C23] bg-[#070B09]">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#1D2C23] text-[#8EA696]">
                <th className="px-4 py-3 font-medium">Header</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Finding &amp; guidance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#16221B]">
              {result.findings.map((finding) => {
                const meta = STATUS_META[finding.status];
                return (
                  <tr key={finding.header} className="align-top">
                    <td className="px-4 py-3 font-mono font-medium text-[#E6F2EA] whitespace-nowrap">
                      {finding.header}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 font-mono font-medium ${meta.colorClass}`}>
                        {finding.status === 'Pass' && (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {finding.status === 'Warn' && (
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {finding.status === 'Missing' && (
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#B6C9BC]">
                      <p className="leading-relaxed">{finding.recommendation}</p>
                      {finding.value && (
                        <p className="mt-1 break-all font-mono text-[11px] text-[#8EA696]">
                          {finding.value}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {result.leaks.length > 0 && (
          <div className="rounded-md border border-[#7C2D12] bg-[#431407]/40 p-4">
            <h3 className="text-xs font-semibold text-[#FED7AA]">
              Information disclosure headers detected
            </h3>
            <ul className="mt-2 space-y-2 text-xs text-[#FDBA74]">
              {result.leaks.map((leak) => (
                <li key={leak.header}>
                  <span className="font-mono text-[#E6F2EA]">
                    {leak.header}: {leak.value}
                  </span>{' '}
                  — {leak.advice}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
