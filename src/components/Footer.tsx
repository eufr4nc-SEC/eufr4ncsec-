interface FooterProps {
  onNavigate: (sectionId: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#1D2C23] bg-[#070B09]">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('top');
              }}
              className="glitch-brand text-lg font-bold tracking-tight"
              data-text="eufr4ncsec"
            >
              eufr4ncsec
            </a>
            <p className="mt-1.5 max-w-sm text-sm text-[#8EA696]">
              Personal cybersecurity research log, code snippets, and local browser tools.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-7 gap-y-2 text-sm font-medium text-[#9DB4A5]"
          >
            {[
              { label: 'Labs', id: 'labs' },
              { label: 'Profile', id: 'profile' },
              { label: 'Research Log', id: 'notes' },
              { label: 'Tools', id: 'tools' },
              { label: 'Focus', id: 'capabilities' },
              { label: 'FAQ', id: 'faq' },
              { label: 'Contact', id: 'contact' },
            ].map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(link.id);
                }}
                className="whitespace-nowrap hover:text-[#4ADE80]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-[#1D2C23] pt-6 text-xs text-[#8EA696] sm:flex-row sm:items-center">
          <p>© 2026 eufr4ncsec.com. All rights reserved.</p>
          <p>
            Contact:{' '}
            <a
              href="mailto:security@eufr4ncsec.com"
              className="font-mono text-[#4ADE80] hover:text-[#86EFAC]"
            >
              security@eufr4ncsec.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
