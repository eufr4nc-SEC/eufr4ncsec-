import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Terminal } from 'lucide-react';
import { INITIAL_RESEARCH_POSTS, type ResearchPost } from '../data/siteData';

interface TerminalEntry {
  id: number;
  command: string;
  output: string[];
  accent?: boolean;
}

interface InteractiveTerminalProps {
  onNavigate: (sectionId: string) => void;
  onToggleMatrix: () => void;
  matrixEnabled: boolean;
}

const ASCII_BANNER = [
  '             __      _  _                      ',
  '  ___ _   _ / _|_ __| || |  _ __   ___ ___  ___',
  ' / _ \\ | | | |_| \'__| || |_| \'_ \\ / __/ __|/ _ \\',
  '|  __/ |_| |  _| |  |__   _| | | | (__\\__ \\  __/',
  ' \\___|\\__,_|_| |_|     |_| |_| |_|\\___|___/\\___|',
];

const QUICK_CMDS = ['help', 'whoami', 'ls labs', 'ls posts', 'open tools', 'matrix'];

function getSavedPostTitles(): string[] {
  try {
    const raw = localStorage.getItem('eufr4ncsec_research_posts_v1');
    const posts = raw ? (JSON.parse(raw) as ResearchPost[]) : INITIAL_RESEARCH_POSTS;
    if (Array.isArray(posts) && posts.length > 0) {
      return posts.slice(0, 6).map((p) => `• [${p.category}] ${p.title} (${p.createdAt})`);
    }
  } catch {
    // Fallback
  }
  return INITIAL_RESEARCH_POSTS.map((p) => `• [${p.category}] ${p.title} (${p.createdAt})`);
}

function getSavedLabSummary(): string[] {
  try {
    const raw = localStorage.getItem('eufr4ncsec_training_labs_v1');
    if (raw) {
      const labs = JSON.parse(raw) as { name: string; status: string; track: string }[];
      if (Array.isArray(labs) && labs.length > 0) {
        return labs.slice(0, 6).map((l) => `• [${l.status.toUpperCase()}] ${l.name} — ${l.track}`);
      }
    }
  } catch {
    // Fallback
  }
  return [
    '• [ACTIVE] Web Security Academy: XSS & CSP — Web App',
    '• [ACTIVE] Linux Privilege Escalation Basics — Linux',
    '• [COMPLETED] HTTP Security Headers Lab — Web App',
    '• [QUEUED] Wireshark Packet Triage — Network',
  ];
}

function getProfileBio(): string[] {
  try {
    const raw = localStorage.getItem('eufr4ncsec_profile_v1');
    if (raw) {
      const p = JSON.parse(raw) as { handle?: string; role?: string; skills?: string };
      return [
        `${p.handle || 'eufr4ncsec'} — ${p.role || 'Security Researcher in Training'}`,
        `Focus: ${p.skills || 'Linux · HTTP Security · Networking · Python · CTF Writeups'}`,
      ];
    }
  } catch {
    // Fallback
  }
  return [
    'eufr4ncsec — Security Researcher in Training',
    'Focus: Linux · HTTP Security · Networking · Python · CTF Writeups',
  ];
}

export function InteractiveTerminal({
  onNavigate,
  onToggleMatrix,
  matrixEnabled,
}: InteractiveTerminalProps) {
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 1,
      command: 'whoami',
      output: [
        'eufr4ncsec — Security Researcher in Training',
        'Type "help" or click a command chip below to jump around the lab.',
      ],
    },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>(['whoami']);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const nextId = useRef(2);
  const inputRef = useRef<HTMLInputElement>(null);

  const runCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    const lower = cmd.toLowerCase();

    let output: string[] = [];
    let accent = false;

    if (lower === 'clear') {
      setEntries([]);
      setInput('');
      return;
    } else if (lower === 'help') {
      output = [
        'Available commands:',
        '  help          Show this command list',
        '  whoami        Read your active researcher profile',
        '  ls labs       List training labs from the board',
        '  ls posts      List recent research log entries',
        '  cat banner    Display ASCII eufr4ncsec banner',
        '  open labs     Jump to Training Labs tracker',
        '  open profile  Jump to Profile & Uploads',
        '  open notes    Jump to Research Log composer',
        '  open tools    Jump to Security Workbench',
        '  matrix        Toggle live matrix rain backdrop',
        '  clear         Clear terminal output',
      ];
      accent = true;
    } else if (lower === 'whoami') {
      output = getProfileBio();
    } else if (lower === 'ls labs' || lower === 'labs') {
      output = getSavedLabSummary();
    } else if (lower === 'ls posts' || lower === 'posts') {
      output = getSavedPostTitles();
    } else if (lower === 'cat banner' || lower === 'banner') {
      output = ASCII_BANNER;
      accent = true;
    } else if (lower === 'matrix') {
      onToggleMatrix();
      output = [`Matrix rain background: ${matrixEnabled ? 'OFF' : 'ON'}`];
      accent = true;
    } else if (lower === 'open labs' || lower === 'cd labs') {
      onNavigate('labs');
      output = ['Scrolling to #labs ...'];
    } else if (lower === 'open profile' || lower === 'cd profile') {
      onNavigate('profile');
      output = ['Scrolling to #profile ...'];
    } else if (lower === 'open notes' || lower === 'cd notes' || lower === 'open log') {
      onNavigate('notes');
      output = ['Scrolling to #notes ...'];
    } else if (lower === 'open tools' || lower === 'cd tools') {
      onNavigate('tools');
      output = ['Scrolling to #tools ...'];
    } else if (lower === 'date') {
      output = [new Date().toUTCString()];
    } else if (lower === 'uname -a') {
      output = ['eufr4ncsec-lab 6.x browser-sandbox local-storage x86_64'];
    } else {
      output = [`Command not found: ${cmd}. Try "help".`];
    }

    setEntries((prev) => [
      ...prev.slice(-7),
      { id: nextId.current++, command: cmd, output, accent },
    ]);
    setHistory((prev) => [cmd, ...prev.filter((c) => c !== cmd)].slice(0, 20));
    setHistoryIdx(-1);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCommand(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(history[next]);
      }
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="terminal-glow overflow-hidden rounded-lg border border-[#243B2C] bg-[#060A08]/95 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between border-b border-[#1D2C23] bg-[#0B120E] px-4 py-2.5">
        <span className="inline-flex items-center gap-2 font-mono text-xs font-medium text-[#4ADE80]">
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          eufr4ncsec@lab:~
        </span>
        <span className="font-mono text-[11px] text-[#7D9A87]">interactive shell</span>
      </div>

      <div className="max-h-52 space-y-3 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
        {entries.map((entry) => (
          <div key={entry.id}>
            <p className="text-[#E6F2EA]">
              <span className="text-[#4ADE80]">$ </span>
              {entry.command}
            </p>
            <div className={`mt-1 whitespace-pre-wrap ${entry.accent ? 'text-[#4ADE80]' : 'text-[#A3BDAC]'}`}>
              {entry.output.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#1D2C23] bg-[#080D0A] px-4 py-2.5"
      >
        <label htmlFor="hero-shell-input" className="font-mono text-xs font-bold text-[#4ADE80]">
          $
        </label>
        <input
          ref={inputRef}
          id="hero-shell-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
          placeholder="type help, ls labs, cat banner, open tools..."
          className="w-full bg-transparent font-mono text-xs text-[#E6F2EA] placeholder-[#5B7564] focus:outline-none"
        />
      </form>

      <div className="flex flex-wrap gap-1.5 border-t border-[#1D2C23] bg-[#0B120E] px-4 py-2">
        {QUICK_CMDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              runCommand(cmd);
            }}
            className="rounded border border-[#1E3125] bg-[#070B09] px-2.5 py-1 font-mono text-[11px] text-[#8FB09A] transition-colors hover:border-[#4ADE80] hover:text-[#4ADE80]"
          >
            {cmd}
          </button>
        ))}
      </div>
    </div>
  );
}
