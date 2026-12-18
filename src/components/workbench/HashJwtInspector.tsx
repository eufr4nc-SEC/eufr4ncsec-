import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy } from 'lucide-react';
import { SAMPLE_JWT } from '../../data/siteData';
import { computeDigest, decodeJwt } from '../../utils/security';

type Algo = 'SHA-256' | 'SHA-384' | 'SHA-512';

export function HashJwtInspector() {
  const [hashInput, setHashInput] = useState('eufr4ncsec-lab-sample-v1.tar.gz');
  const [algo, setAlgo] = useState<Algo>('SHA-256');
  const [digest, setDigest] = useState({ hex: '', base64: '' });
  const [copiedHex, setCopiedHex] = useState(false);

  const [jwtInput, setJwtInput] = useState(SAMPLE_JWT);
  const jwt = useMemo(() => decodeJwt(jwtInput), [jwtInput]);

  useEffect(() => {
    let cancelled = false;
    computeDigest(algo, hashInput)
      .then((res) => {
        if (!cancelled) setDigest(res);
      })
      .catch(() => {
        if (!cancelled) setDigest({ hex: '', base64: '' });
      });
    return () => {
      cancelled = true;
    };
  }, [algo, hashInput]);

  const handleCopyHex = async () => {
    if (!digest.hex) return;
    try {
      await navigator.clipboard.writeText(digest.hex);
      setCopiedHex(true);
      setTimeout(() => setCopiedHex(false), 1800);
    } catch {
      setCopiedHex(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#E6F2EA]">
              Cryptographic hash generator
            </h3>
            <p className="mt-1 text-xs text-[#8EA696]">
              Generated natively via the browser Web Crypto API.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-md border border-[#1D2C23] bg-[#070B09] p-1">
            {(['SHA-256', 'SHA-384', 'SHA-512'] as Algo[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setAlgo(item)}
                className={`rounded px-2.5 py-1 font-mono text-xs font-medium whitespace-nowrap transition-colors ${
                  algo === item
                    ? 'bg-[#22C55E] font-semibold text-[#041108]'
                    : 'text-[#B6C9BC] hover:text-[#E6F2EA]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <textarea
          aria-label="Text to hash"
          value={hashInput}
          onChange={(e) => {
            setHashInput(e.target.value);
            setCopiedHex(false);
          }}
          rows={5}
          spellCheck={false}
          className="w-full rounded-md border border-[#24372B] bg-[#070B09] p-4 font-mono text-xs leading-relaxed text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
          placeholder="Type or paste text to hash..."
        />

        <div className="space-y-4 rounded-md border border-[#1D2C23] bg-[#070B09] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#8EA696]">{algo} Hex digest</span>
              <button
                type="button"
                onClick={handleCopyHex}
                className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#4ADE80] hover:text-[#86EFAC]"
              >
                {copiedHex ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 break-all font-mono text-xs leading-relaxed text-[#4ADE80]">
              {digest.hex || 'Calculating...'}
            </p>
          </div>
          <div className="border-t border-[#1D2C23] pt-3">
            <span className="text-xs font-medium text-[#8EA696]">Base64 digest</span>
            <p className="mt-1.5 break-all font-mono text-xs leading-relaxed text-[#B6C9BC]">
              {digest.base64 || 'Calculating...'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#E6F2EA]">
              JWT decoder &amp; claim check
            </h3>
            <p className="mt-1 text-xs text-[#8EA696]">
              Inspect JSON Web Token headers, expiration claims, and algorithm safety offline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJwtInput(SAMPLE_JWT)}
            className="font-mono text-xs font-medium text-[#4ADE80] whitespace-nowrap hover:text-[#86EFAC]"
          >
            Load sample token
          </button>
        </div>

        <textarea
          aria-label="JWT token string"
          value={jwtInput}
          onChange={(e) => setJwtInput(e.target.value)}
          rows={5}
          spellCheck={false}
          className="w-full rounded-md border border-[#24372B] bg-[#070B09] p-4 font-mono text-xs leading-relaxed text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
          placeholder="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
        />

        {!jwt.validFormat ? (
          <div className="rounded-md border border-[#7C2D12] bg-[#431407]/40 p-4 text-xs text-[#FED7AA]">
            {jwt.error}
          </div>
        ) : (
          <div className="space-y-4 rounded-md border border-[#1D2C23] bg-[#070B09] p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-[#8EA696]">Header</p>
                <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-[#4ADE80]">
                  {JSON.stringify(jwt.header, null, 2)}
                </pre>
              </div>
              <div>
                <p className="text-xs font-medium text-[#8EA696]">Payload claims</p>
                <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-[#E6F2EA]">
                  {JSON.stringify(jwt.payload, null, 2)}
                </pre>
              </div>
            </div>

            <ul className="space-y-2 border-t border-[#1D2C23] pt-4">
              {jwt.notes.map((note) => (
                <li
                  key={note.text}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[#B6C9BC]"
                >
                  {note.level === 'ok' ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
                  )}
                  <span>{note.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
