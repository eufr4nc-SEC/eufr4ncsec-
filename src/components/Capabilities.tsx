import { CAPABILITIES } from '../data/siteData';
import { ResilientImage } from './ResilientImage';

export function Capabilities() {
  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-heading"
      className="border-b border-[#1D2C23] bg-[#0A100D] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2
            id="capabilities-heading"
            className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#E6F2EA]"
          >
            Current study tracks &amp; lab focus
          </h2>
          <p className="mt-4 text-base leading-[1.65] text-[#B6C9BC]">
            Hands-on areas I am actively studying, breaking down, and documenting through labs and small defensive scripts.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {CAPABILITIES.map((cap) => {
            const colClass = cap.span === 'wide' ? 'lg:col-span-7' : 'lg:col-span-5';
            return (
              <article
                key={cap.index}
                className={`${colClass} flex flex-col justify-between overflow-hidden rounded-lg border border-[#1D2C23] bg-[#0D1410]`}
              >
                <div className="p-7 sm:p-8">
                  <p className="font-mono text-xs font-medium text-[#8EA696]">
                    {cap.category}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold tracking-tight text-[#E6F2EA] sm:text-2xl">
                    <span className="font-mono text-base font-medium text-[#4ADE80] tabular-nums mr-2">
                      {cap.index}
                    </span>
                    {cap.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.65] text-[#B6C9BC]">
                    {cap.summary}
                  </p>

                  <ul className="mt-6 space-y-2.5 border-t border-[#1D2C23] pt-5 text-sm text-[#B6C9BC]">
                    {cap.points.map((point) => (
                      <li key={point} className="leading-[1.5]">
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>

                {cap.image && (
                  <div className="relative h-56 w-full border-t border-[#1D2C23] bg-[#070B09] sm:h-64">
                    <ResilientImage
                      src={cap.image}
                      alt={cap.imageAlt ?? cap.title}
                      fallbackTitle={cap.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
