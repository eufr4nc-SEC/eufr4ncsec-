import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Plus, RotateCcw, Trash2, X } from 'lucide-react';

type LabStatus = 'Queued' | 'Active' | 'Completed';
type LabDifficulty = 'Easy' | 'Medium' | 'Hard';
type LabTrack = 'Web App' | 'Linux' | 'Network' | 'Auth & API' | 'CTF';

interface TrainingLab {
  id: string;
  name: string;
  track: LabTrack;
  difficulty: LabDifficulty;
  status: LabStatus;
  platform: string;
  url: string;
  hours: number;
  notes: string;
}

const STORAGE_KEY = 'eufr4ncsec_training_labs_v1';

const INITIAL_LABS: TrainingLab[] = [
  {
    id: 'lab-headers',
    name: 'HTTP Security Headers & CSP Hardening',
    track: 'Web App',
    difficulty: 'Easy',
    status: 'Completed',
    platform: 'Local Lab',
    url: '',
    hours: 3,
    notes: 'Audited HSTS, CSP, frame-ancestors, and stripped server banners using Header Auditor.',
  },
  {
    id: 'lab-xss-csp',
    name: 'PortSwigger Academy: XSS & CSP Bypass Basics',
    track: 'Web App',
    difficulty: 'Medium',
    status: 'Active',
    platform: 'PortSwigger',
    url: 'https://portswigger.net/web-security/cross-site-scripting',
    hours: 5,
    notes: 'Practicing DOM sinks, safe output encoding, and report-only rollout checks.',
  },
  {
    id: 'lab-linux-privesc',
    name: 'Linux Privilege Escalation Enumeration',
    track: 'Linux',
    difficulty: 'Medium',
    status: 'Active',
    platform: 'Home VM',
    url: '',
    hours: 4,
    notes: 'Reviewing SUID binaries, sudoers misconfigurations, cron permissions, and SSH hardening.',
  },
  {
    id: 'lab-jwt-claims',
    name: 'JWT Algorithm & Expiration Audit Lab',
    track: 'Auth & API',
    difficulty: 'Easy',
    status: 'Completed',
    platform: 'Local Lab',
    url: '',
    hours: 2,
    notes: 'Tested alg allow-listing, missing exp claims, and issuer validation rules.',
  },
  {
    id: 'lab-wireshark',
    name: 'Wireshark TCP Stream & DNS Packet Triage',
    track: 'Network',
    difficulty: 'Medium',
    status: 'Queued',
    platform: 'PCAP Pack',
    url: '',
    hours: 0,
    notes: 'Upcoming weekend lab covering filter syntax, TLS handshakes, and DNS anomaly checks.',
  },
];

const STATUS_STYLE: Record<LabStatus, string> = {
  Completed: 'text-[#4ADE80]',
  Active: 'text-[#FCD34D]',
  Queued: 'text-[#8EA696]',
};

const NEXT_STATUS: Record<LabStatus, LabStatus> = {
  Queued: 'Active',
  Active: 'Completed',
  Completed: 'Queued',
};

function loadLabs(): TrainingLab[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as TrainingLab[];
    }
  } catch {
    // Ignore storage errors
  }
  return INITIAL_LABS;
}

export function TrainingLabs() {
  const [labs, setLabs] = useState<TrainingLab[]>(loadLabs);
  const [statusFilter, setStatusFilter] = useState<'All' | LabStatus>('All');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [track, setTrack] = useState<LabTrack>('Web App');
  const [difficulty, setDifficulty] = useState<LabDifficulty>('Easy');
  const [status, setStatus] = useState<LabStatus>('Active');
  const [platform, setPlatform] = useState('Home Lab');
  const [url, setUrl] = useState('');
  const [hours, setHours] = useState('2');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(labs));
    } catch {
      // Ignore storage errors
    }
  }, [labs]);

  const filteredLabs = useMemo(() => {
    if (statusFilter === 'All') return labs;
    return labs.filter((lab) => lab.status === statusFilter);
  }, [labs, statusFilter]);

  const completedCount = labs.filter((l) => l.status === 'Completed').length;
  const activeCount = labs.filter((l) => l.status === 'Active').length;
  const totalHours = labs.reduce((sum, l) => sum + (Number.isFinite(l.hours) ? l.hours : 0), 0);
  const completionPct = labs.length > 0 ? Math.round((completedCount / labs.length) * 100) : 0;

  const handleCycleStatus = (id: string) => {
    setLabs((prev) =>
      prev.map((lab) =>
        lab.id === id ? { ...lab, status: NEXT_STATUS[lab.status] } : lab
      )
    );
  };

  const handleDelete = (id: string) => {
    setLabs((prev) => prev.filter((lab) => lab.id !== id));
  };

  const handleAddLab = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Enter a lab name.');
      return;
    }
    if (url.trim() && !/^https?:\/\//i.test(url.trim())) {
      setFormError('URL must start with http:// or https://');
      return;
    }
    setFormError('');

    const parsedHours = Math.max(0, Number(hours) || 0);
    const nextLab: TrainingLab = {
      id: `lab-${Date.now()}`,
      name: name.trim(),
      track,
      difficulty,
      status,
      platform: platform.trim() || 'Home Lab',
      url: url.trim(),
      hours: parsedHours,
      notes: notes.trim(),
    };
    setLabs((prev) => [nextLab, ...prev]);
    setName('');
    setUrl('');
    setNotes('');
    setHours('2');
    setShowForm(false);
  };

  return (
    <section
      id="labs"
      aria-labelledby="labs-heading"
      className="border-b border-[#1D2C23] bg-[#070B09] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2
              id="labs-heading"
              className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#E6F2EA]"
            >
              Training labs mission board
            </h2>
            <p className="mt-4 text-base leading-[1.65] text-[#B6C9BC]">
              Track every room, box, and local lab you are working through. Click any status label to advance it from Queued to Active to Completed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#041108] whitespace-nowrap transition-colors hover:bg-[#4ADE80]"
            >
              {showForm ? (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  Close form
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add lab
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setLabs(INITIAL_LABS)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#1D2C23] bg-[#0D1410] px-3.5 py-2 text-xs font-medium text-[#8EA696] whitespace-nowrap transition-colors hover:border-[#4ADE80] hover:text-[#E6F2EA]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset labs
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 rounded-lg border border-[#1D2C23] bg-[#0D1410] p-6 sm:grid-cols-4 sm:items-center">
          <div>
            <p className="font-mono text-xs text-[#8EA696]">Completed</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#4ADE80] tabular-nums">
              {completedCount}/{labs.length}
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#8EA696]">In progress</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#FCD34D] tabular-nums">
              {activeCount}
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#8EA696]">Hours logged</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#E6F2EA] tabular-nums">
              {totalHours} hrs
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between font-mono text-xs text-[#8EA696]">
              <span>Progress</span>
              <span className="text-[#4ADE80] tabular-nums">{completionPct}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#16221B]">
              <div
                className="h-full bg-gradient-to-r from-[#16A34A] to-[#4ADE80] transition-all duration-200"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleAddLab}
            className="mt-6 rounded-lg border border-[#243B2C] bg-[#0D1410] p-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label htmlFor="lab-name" className="block text-xs font-medium text-[#B6C9BC]">
                  Lab name
                </label>
                <input
                  id="lab-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. SQL Injection UNION Lab"
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lab-track" className="block text-xs font-medium text-[#B6C9BC]">
                  Track
                </label>
                <select
                  id="lab-track"
                  value={track}
                  onChange={(e) => setTrack(e.target.value as LabTrack)}
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                >
                  {(['Web App', 'Linux', 'Network', 'Auth & API', 'CTF'] as LabTrack[]).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lab-diff" className="block text-xs font-medium text-[#B6C9BC]">
                  Difficulty
                </label>
                <select
                  id="lab-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as LabDifficulty)}
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                >
                  {(['Easy', 'Medium', 'Hard'] as LabDifficulty[]).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lab-platform" className="block text-xs font-medium text-[#B6C9BC]">
                  Platform
                </label>
                <input
                  id="lab-platform"
                  type="text"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lab-status" className="block text-xs font-medium text-[#B6C9BC]">
                  Status
                </label>
                <select
                  id="lab-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LabStatus)}
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                >
                  {(['Queued', 'Active', 'Completed'] as LabStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lab-hours" className="block text-xs font-medium text-[#B6C9BC]">
                  Hours spent
                </label>
                <input
                  id="lab-hours"
                  type="number"
                  min={0}
                  step={0.5}
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 font-mono text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lab-url" className="block text-xs font-medium text-[#B6C9BC]">
                  Lab URL (optional)
                </label>
                <input
                  id="lab-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 font-mono text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="lab-notes" className="block text-xs font-medium text-[#B6C9BC]">
                  Short notes
                </label>
                <input
                  id="lab-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Key takeaway, technique practiced, or command to remember..."
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-medium text-[#FCA5A5]" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="mt-5 inline-flex min-h-[40px] items-center justify-center rounded-md bg-[#22C55E] px-5 py-2 text-xs font-semibold text-[#041108] transition-colors hover:bg-[#4ADE80]"
            >
              Add to mission board
            </button>
          </form>
        )}

        <div className="mt-8 flex w-fit flex-wrap items-center gap-1 rounded-md border border-[#1D2C23] bg-[#0D1410] p-1">
          {(['All', 'Active', 'Completed', 'Queued'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setStatusFilter(item)}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === item
                  ? 'bg-[#22C55E] font-semibold text-[#041108]'
                  : 'text-[#9DB4A5] hover:text-[#E6F2EA]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredLabs.map((lab) => (
            <article
              key={lab.id}
              className="lab-card flex flex-col justify-between rounded-lg border border-[#1D2C23] bg-[#0D1410] p-6 transition-colors duration-200 hover:border-[#4ADE80]/60"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-mono text-xs text-[#8EA696]">
                    {lab.track} · {lab.difficulty}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDelete(lab.id)}
                    aria-label={`Delete ${lab.name}`}
                    className="text-[#6B8574] hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#E6F2EA]">
                  {lab.name}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-[#B6C9BC]">
                  {lab.notes || 'No lab notes added yet.'}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#1D2C23] pt-4">
                <button
                  type="button"
                  onClick={() => handleCycleStatus(lab.id)}
                  className={`font-mono text-xs font-semibold hover:underline ${STATUS_STYLE[lab.status]}`}
                  title="Click to cycle status"
                >
                  {lab.status}
                </button>

                <div className="flex items-center gap-3 font-mono text-[11px] text-[#8EA696] tabular-nums">
                  <span>{lab.platform} · {lab.hours}h</span>
                  {lab.url && (
                    <a
                      href={lab.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${lab.name}`}
                      className="text-[#4ADE80] hover:text-[#86EFAC]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
