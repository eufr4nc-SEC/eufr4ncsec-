import { useMemo, useState } from 'react';
import { calculateCidr } from '../../utils/security';

const CIDR_PRESETS = [
  { label: 'Lab /16', value: '10.20.0.0/16' },
  { label: 'Cluster /22', value: '10.20.16.0/22' },
  { label: 'Private DB /26', value: '10.20.24.0/26' },
  { label: 'Home LAN /24', value: '192.168.10.0/24' },
  { label: 'Link /31', value: '172.16.4.12/31' },
];

export function CidrPlanner() {
  const [input, setInput] = useState('10.20.16.0/22');
  const result = useMemo(() => calculateCidr(input), [input]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-5">
        <div>
          <label
            htmlFor="cidr-input"
            className="block text-sm font-medium text-[#E6F2EA]"
          >
            IPv4 CIDR block
          </label>
          <p className="mt-1 text-xs text-[#8EA696]">
            Plan non-overlapping subnets, isolated lab VLANs, and firewall allow-lists.
          </p>
          <input
            id="cidr-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            placeholder="10.20.16.0/22"
            className="mt-3 w-full rounded-md border border-[#24372B] bg-[#070B09] px-4 py-3 font-mono text-sm text-[#4ADE80] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CIDR_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setInput(preset.value)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                input === preset.value
                  ? 'border-[#22C55E] bg-[#22C55E] font-semibold text-[#041108]'
                  : 'border-[#1D2C23] bg-[#070B09] text-[#B6C9BC] hover:border-[#4ADE80] hover:text-[#E6F2EA]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {!result.valid ? (
          <p className="rounded-md border border-[#7C2D12] bg-[#431407]/40 p-4 text-xs text-[#FED7AA]">
            {result.error}
          </p>
        ) : (
          <div className="rounded-md border border-[#1D2C23] bg-[#070B09] p-4 text-xs text-[#B6C9BC]">
            <p className="font-medium text-[#E6F2EA]">Address scope</p>
            <p className="mt-1">
              {result.scope} · {result.ipClass}
            </p>
            <p className="mt-3 text-[#8EA696]">
              Normalized CIDR:{' '}
              <span className="font-mono text-[#4ADE80]">{result.inputCidr}</span>
            </p>
          </div>
        )}
      </div>

      <div className="lg:col-span-7">
        <div className="overflow-hidden rounded-md border border-[#1D2C23] bg-[#070B09]">
          <dl className="divide-y divide-[#16221B]">
            {[
              { label: 'Network address', value: result.networkAddress },
              { label: 'Broadcast address', value: result.broadcastAddress },
              { label: 'First usable host', value: result.firstUsable },
              { label: 'Last usable host', value: result.lastUsable },
              { label: 'Subnet mask', value: result.subnetMask },
              { label: 'Wildcard mask', value: result.wildcardMask },
              {
                label: 'Total IP addresses',
                value: result.valid ? result.totalAddresses.toLocaleString() : '-',
              },
              {
                label: 'Usable host addresses',
                value: result.valid ? result.usableHosts.toLocaleString() : '-',
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-sm"
              >
                <dt className="text-[#8EA696]">{row.label}</dt>
                <dd className="font-mono font-medium text-[#E6F2EA] tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {result.valid && (
          <div className="mt-4 rounded-md border border-[#1D2C23] bg-[#070B09] p-4">
            <div className="flex items-center justify-between font-mono text-xs text-[#8EA696]">
              <span>Network bits ({result.prefix})</span>
              <span>Host bits ({32 - result.prefix})</span>
            </div>
            <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-[#16221B]">
              <div
                className="h-full bg-[#22C55E] transition-all duration-200"
                style={{ width: `${(result.prefix / 32) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
