import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { IMAGES, PROOF_METRICS } from '../data/siteData';
import { ResilientImage } from './ResilientImage';
import { MatrixRain } from './MatrixRain';
import { InteractiveTerminal } from './InteractiveTerminal';

interface HeroProps {
  onNavigate: (sectionId: string) => void;
}

export function Hero({ onNavigate }: HeroProps) {
  const [matrixEnabled, setMatrixEnabled] = useState(true);

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="crt-grid relative overflow-hidden border-b border-[#1D2C23] bg-[#070B09]"
    >
      <MatrixRain enabled={matrixEnabled} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-[#22C55E]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070B09]/70 via-[#070B09]/78 to-[#070B09]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 pt-12 pb-14 lg:px-8 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-sm font-medium text-[#4ADE80]">
                  Security Researcher in Training · Blog &amp; Labs
                </p>
                <button
                  type="button"
                  onClick={() => setMatrixEnabled((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#1D2C23] bg-[#0D1410]/90 px-2.5 py-1 font-mono text-[11px] font-medium text-[#B6C9BC] transition-colors hover:border-[#4ADE80] hover:text-[#4ADE80]"
                >
                  <Sparkles className="h-3 w-3 text-[#4ADE80]" aria-hidden="true" />
                  Matrix FX: {matrixEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <h1
                id="hero-heading"
                className="mt-5 font-display text-[clamp(2.75rem,5.5vw,4.75rem)] font-bold leading-[1.02] tracking-[-0.03em] text-[#E6F2EA]"
              >
                <span className="glitch-brand" data-text="eufr4ncsec">
                  eufr4ncsec
                </span>
              </h1>

              <p className="mt-5 max-w-xl font-display text-xl font-semibold leading-snug text-[#E6F2EA] sm:text-2xl">
                Personal blog, live training labs, and late-night terminal notes.
              </p>

              <p className="mt-4 max-w-xl text-base leading-[1.65] text-[#B6C9BC]">
                Documenting every box, HTTP header check, packet capture, and snippet as I train in cybersecurity—complete with an editable profile, file vault, and local workbench.
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#22C55E] px-6 py-2.5 text-sm font-semibold text-[#041108] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#4ADE80]"
              >
                Post a Research Note
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('labs')}
                className="inline-flex min-h-[44px] items-center border-b border-[#4ADE80]/50 font-mono text-sm font-medium text-[#E6F2EA] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#4ADE80] hover:text-[#4ADE80]"
              >
                Explore Training Labs
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="terminal-glow relative h-72 w-full overflow-hidden rounded-lg border border-[#243B2C] bg-[#0D1410] sm:h-96 lg:h-full lg:min-h-[380px]">
              <ResilientImage
                src={IMAGES.heroDesk}
                alt="Dark dual-monitor cybersecurity workstation showing green terminal logs and network topology graphs"
                fallbackTitle="eufr4ncsec Lab Workstation"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070B09]/92 via-[#070B09]/35 to-transparent p-6">
                <p className="font-mono text-xs font-medium text-[#4ADE80]">
                  Hover eufr4ncsec to trigger rapid glitch
                </p>
                <p className="mt-1 text-sm font-medium text-[#E6F2EA]">
                  Try the interactive shell directly below to inspect labs and jump around
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <InteractiveTerminal
            onNavigate={onNavigate}
            onToggleMatrix={() => setMatrixEnabled((v) => !v)}
            matrixEnabled={matrixEnabled}
          />
        </div>

        <dl className="mt-10 grid grid-cols-1 border-t border-[#1D2C23] pt-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {PROOF_METRICS.map((item, idx) => (
            <div
              key={item.label}
              className={`py-4 lg:py-0 ${
                idx !== 0 ? 'sm:border-l sm:border-[#1D2C23] sm:pl-6 lg:pl-8' : ''
              } ${idx === 2 ? 'sm:border-l-0 sm:pl-0 lg:border-l lg:pl-8' : ''}`}
            >
              <dd className="font-mono text-2xl font-semibold tracking-tight text-[#4ADE80] tabular-nums sm:text-[26px]">
                {item.value}
              </dd>
              <dt className="mt-1 text-sm font-semibold text-[#E6F2EA]">{item.label}</dt>
              <p className="mt-0.5 text-xs text-[#8EA696]">{item.context}</p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
