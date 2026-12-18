import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/siteData';

export function KnowledgeFaq() {
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-b border-[#1D2C23] bg-[#070B09] py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <h2
            id="faq-heading"
            className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#E6F2EA]"
          >
            Common questions
          </h2>
          <p className="mt-4 text-sm leading-[1.65] text-[#B6C9BC]">
            Quick answers about privacy, how these browser-local tools run, and the baseline practices behind my lab notes.
          </p>
        </div>

        <div className="divide-y divide-[#1D2C23] border-y border-[#1D2C23] lg:col-span-8">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => setOpenId(isOpen ? '' : item.id)}
                  className="flex w-full items-start justify-between gap-6 py-5 text-left transition-colors hover:text-[#4ADE80]"
                >
                  <div>
                    <span className="block font-mono text-xs font-medium text-[#8EA696]">
                      {item.topic}
                    </span>
                    <span className="mt-1 block font-display text-base font-semibold leading-snug text-[#E6F2EA] sm:text-lg">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`mt-5 h-5 w-5 shrink-0 text-[#8EA696] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#4ADE80]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={`faq-panel-${item.id}`}
                    className="pb-6 pr-8 text-[15px] leading-[1.65] text-[#B6C9BC]"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
