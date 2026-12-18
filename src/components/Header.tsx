import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  onNavigate: (sectionId: string) => void;
}

const NAV_LINKS = [
  { label: 'Labs', id: 'labs' },
  { label: 'Profile', id: 'profile' },
  { label: 'Research Log', id: 'notes' },
  { label: 'Tools', id: 'tools' },
];

export function Header({ onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1D2C23] bg-[#070B09]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('top');
          }}
          className="glitch-brand text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
          data-text="eufr4ncsec"
        >
          eufr4ncsec
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9DB4A5]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(link.id);
              }}
              className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors duration-150 hover:border-[#4ADE80] hover:text-[#E6F2EA]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('notes')}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#041108] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#4ADE80]"
          >
            New Post
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#E6F2EA] hover:bg-[#111A15] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#1D2C23] bg-[#0D1410] px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.id);
                }}
                className="flex min-h-[44px] items-center text-sm font-medium text-[#B6C9BC] hover:text-[#4ADE80]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => handleLinkClick('notes')}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#22C55E] px-4 py-2.5 text-sm font-semibold text-[#041108] hover:bg-[#4ADE80]"
            >
              New Post
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
