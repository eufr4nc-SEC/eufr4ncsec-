import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import {
  Camera,
  Check,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileCode2,
  FileImage,
  FileText,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface ProfileData {
  handle: string;
  role: string;
  location: string;
  bio: string;
  skills: string;
  avatarDataUrl: string | null;
  github: string;
  labPlatform: string;
  website: string;
  email: string;
}

type UploadCategory = 'Screenshot' | 'Script' | 'Report' | 'Config' | 'Other';

interface UploadedArtifact {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: UploadCategory;
  note: string;
  uploadedAt: string;
  dataUrl: string;
  textPreview?: string;
}

const PROFILE_KEY = 'eufr4ncsec_profile_v1';
const UPLOADS_KEY = 'eufr4ncsec_uploads_v1';
const MAX_AVATAR_BYTES = 1.2 * 1024 * 1024;
const MAX_FILE_BYTES = 2 * 1024 * 1024;

const DEFAULT_PROFILE: ProfileData = {
  handle: 'eufr4ncsec',
  role: 'Security Researcher in Training',
  location: 'Home Lab · Remote',
  bio: 'Documenting what I learn across web security, Linux hardening, packet analysis, and CTF writeups. This space holds my profile, lab uploads, and quick browser-local tools.',
  skills: 'Linux · HTTP Security · Networking · Python · Bash · CTF Writeups',
  avatarDataUrl: null,
  github: '',
  labPlatform: '',
  website: 'https://eufr4ncsec.com',
  email: 'security@eufr4ncsec.com',
};

function loadProfile(): ProfileData {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<ProfileData>) };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PROFILE;
}

function loadUploads(): UploadedArtifact[] {
  try {
    const raw = localStorage.getItem(UPLOADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as UploadedArtifact[];
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isTextLike(file: File): boolean {
  if (file.type.startsWith('text/')) return true;
  if (file.type === 'application/json' || file.type === 'application/xml') return true;
  return /\.(md|txt|sh|py|js|ts|json|yaml|yml|conf|cfg|log|sql|http|csv|ini)$/i.test(file.name);
}

function inferCategory(file: File): UploadCategory {
  if (file.type.startsWith('image/')) return 'Screenshot';
  if (/\.(sh|py|js|ts|rb|go|ps1)$/i.test(file.name)) return 'Script';
  if (/\.(pdf|md|txt|doc|docx)$/i.test(file.name)) return 'Report';
  if (/\.(conf|cfg|json|yaml|yml|ini|env|nginx)$/i.test(file.name)) return 'Config';
  return 'Other';
}

function safeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function ProfileSection() {
  const [profile, setProfile] = useState<ProfileData>(loadProfile);
  const [draft, setDraft] = useState<ProfileData>(loadProfile);
  const [editing, setEditing] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');
  const [avatarError, setAvatarError] = useState('');

  const [uploads, setUploads] = useState<UploadedArtifact[]>(loadUploads);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<UploadCategory>('Screenshot');
  const [uploadNote, setUploadNote] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      setAvatarError('Browser storage is full. Try a smaller avatar image.');
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(UPLOADS_KEY, JSON.stringify(uploads));
    } catch {
      setUploadError('Browser storage quota reached. Delete older uploads or export a backup.');
    }
  }, [uploads]);

  const totalStoredBytes = uploads.reduce((sum, item) => sum + item.sizeBytes, 0);
  const skillList = profile.skills
    .split('·')
    .flatMap((part) => part.split(','))
    .map((s) => s.trim())
    .filter(Boolean);

  const handleAvatarFile = (file: File) => {
    setAvatarError('');
    if (!file.type.startsWith('image/')) {
      setAvatarError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Avatar must be under 1.2 MB for local browser storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      setProfile((prev) => ({ ...prev, avatarDataUrl: dataUrl }));
      setDraft((prev) => ({ ...prev, avatarDataUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    setProfile(draft);
    setEditing(false);
    setProfileFeedback('Profile saved locally.');
    setTimeout(() => setProfileFeedback(''), 2200);
  };

  const processUploadFile = (file: File) => {
    setUploadError('');
    setUploadSuccess('');

    if (file.size > MAX_FILE_BYTES) {
      setUploadError(`"${file.name}" exceeds the 2 MB local browser limit.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setUploadError('Could not read file contents.');
        return;
      }

      const saveItem = (textPreview?: string) => {
        const nextItem: UploadedArtifact = {
          id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: uploadTitle.trim() || file.name,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          category: uploadCategory === 'Screenshot' && !file.type.startsWith('image/')
            ? inferCategory(file)
            : uploadCategory,
          note: uploadNote.trim(),
          uploadedAt: new Date().toISOString().slice(0, 10),
          dataUrl,
          textPreview,
        };
        setUploads((prev) => [nextItem, ...prev]);
        setUploadTitle('');
        setUploadNote('');
        setUploadSuccess(`Uploaded "${file.name}" to your local vault.`);
        setTimeout(() => setUploadSuccess(''), 2600);
      };

      if (isTextLike(file)) {
        const textReader = new FileReader();
        textReader.onload = () => {
          const text = typeof textReader.result === 'string' ? textReader.result : '';
          saveItem(text.slice(0, 4000));
        };
        textReader.onerror = () => saveItem();
        textReader.readAsText(file);
      } else {
        saveItem();
      }
    };
    reader.onerror = () => setUploadError('Failed to read selected file.');
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processUploadFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processUploadFile(file);
  };

  const handleDeleteUpload = (id: string) => {
    setUploads((prev) => prev.filter((item) => item.id !== id));
    if (previewId === id) setPreviewId(null);
  };

  const handleExportProfile = () => {
    const payload = {
      profile,
      uploads: uploads.map(({ dataUrl: _omit, ...meta }) => meta),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eufr4ncsec-profile.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const externalLinks = [
    { label: 'GitHub', href: safeHref(profile.github) },
    { label: 'Lab profile', href: safeHref(profile.labPlatform) },
    { label: 'Website', href: safeHref(profile.website) },
  ].filter((item): item is { label: string; href: string } => item.href !== null);

  return (
    <section
      id="profile"
      aria-labelledby="profile-heading"
      className="border-b border-[#1D2C23] bg-[#0A100D] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2
              id="profile-heading"
              className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#E6F2EA]"
            >
              Researcher profile &amp; personal uploads
            </h2>
            <p className="mt-4 text-base leading-[1.65] text-[#B6C9BC]">
              Keep your researcher bio, avatar, links, screenshots, scripts, and lab reports organized in one private local space.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportProfile}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-md border border-[#1D2C23] bg-[#0D1410] px-4 py-2 text-xs font-medium text-[#E6F2EA] whitespace-nowrap transition-colors hover:border-[#4ADE80] lg:self-auto"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export profile JSON
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column: Researcher Profile Card */}
          <div className="rounded-lg border border-[#1D2C23] bg-[#0D1410] p-6 sm:p-7 lg:col-span-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#24372B] bg-[#070B09]">
                  {profile.avatarDataUrl ? (
                    <img
                      src={profile.avatarDataUrl}
                      alt={`${profile.handle} avatar`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-2xl font-bold text-[#4ADE80]">
                      {profile.handle.slice(0, 2).toUpperCase() || 'EU'}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Upload profile photo"
                    className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-md border border-[#1D2C23] bg-[#070B09]/90 text-[#4ADE80] hover:bg-[#22C55E] hover:text-[#041108]"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleAvatarFile(file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>

                <div className="min-w-0">
                  <p className="font-mono text-lg font-bold text-[#E6F2EA] truncate">
                    {profile.handle}
                  </p>
                  <p className="mt-0.5 text-sm text-[#4ADE80]">{profile.role}</p>
                  <p className="mt-1 font-mono text-xs text-[#8EA696]">
                    {profile.location || 'Location unset'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (editing) {
                    setEditing(false);
                    setDraft(profile);
                  } else {
                    setDraft(profile);
                    setEditing(true);
                  }
                }}
                aria-label={editing ? 'Cancel editing profile' : 'Edit profile'}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#1D2C23] bg-[#070B09] px-3 text-xs font-medium text-[#B6C9BC] whitespace-nowrap shrink-0 hover:border-[#4ADE80] hover:text-[#E6F2EA]"
              >
                {editing ? (
                  <>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Cancel
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </>
                )}
              </button>
            </div>

            {avatarError && (
              <p className="mt-3 text-xs font-medium text-[#FCA5A5]" role="alert">
                {avatarError}
              </p>
            )}
            {profile.avatarDataUrl && !editing && (
              <button
                type="button"
                onClick={() => {
                  setProfile((prev) => ({ ...prev, avatarDataUrl: null }));
                  setDraft((prev) => ({ ...prev, avatarDataUrl: null }));
                }}
                className="mt-3 text-xs text-[#8EA696] hover:text-[#FCA5A5]"
              >
                Remove avatar photo
              </button>
            )}

            {profileFeedback && (
              <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-[#4ADE80]" role="status">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {profileFeedback}
              </p>
            )}

            {editing ? (
              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4 border-t border-[#1D2C23] pt-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-handle" className="block text-xs font-medium text-[#B6C9BC]">
                      Handle / Name
                    </label>
                    <input
                      id="prof-handle"
                      type="text"
                      value={draft.handle}
                      onChange={(e) => setDraft({ ...draft, handle: e.target.value })}
                      className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-location" className="block text-xs font-medium text-[#B6C9BC]">
                      Location / Lab
                    </label>
                    <input
                      id="prof-location"
                      type="text"
                      value={draft.location}
                      onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                      className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="prof-role" className="block text-xs font-medium text-[#B6C9BC]">
                    Role / Headline
                  </label>
                  <input
                    id="prof-role"
                    type="text"
                    value={draft.role}
                    onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-bio" className="block text-xs font-medium text-[#B6C9BC]">
                    Bio / Current learning goals
                  </label>
                  <textarea
                    id="prof-bio"
                    rows={3}
                    value={draft.bio}
                    onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] p-3 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-skills" className="block text-xs font-medium text-[#B6C9BC]">
                    Focus topics (comma-separated)
                  </label>
                  <input
                    id="prof-skills"
                    type="text"
                    value={draft.skills}
                    onChange={(e) => setDraft({ ...draft, skills: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 font-mono text-xs text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-github" className="block text-xs font-medium text-[#B6C9BC]">
                      GitHub URL
                    </label>
                    <input
                      id="prof-github"
                      type="url"
                      value={draft.github}
                      onChange={(e) => setDraft({ ...draft, github: e.target.value })}
                      placeholder="https://github.com/..."
                      className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 font-mono text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-lab" className="block text-xs font-medium text-[#B6C9BC]">
                      HTB / THM URL
                    </label>
                    <input
                      id="prof-lab"
                      type="url"
                      value={draft.labPlatform}
                      onChange={(e) => setDraft({ ...draft, labPlatform: e.target.value })}
                      placeholder="https://tryhackme.com/..."
                      className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 font-mono text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-website" className="block text-xs font-medium text-[#B6C9BC]">
                      Website URL
                    </label>
                    <input
                      id="prof-website"
                      type="url"
                      value={draft.website}
                      onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                      className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 font-mono text-xs text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-email" className="block text-xs font-medium text-[#B6C9BC]">
                      Contact email
                    </label>
                    <input
                      id="prof-email"
                      type="email"
                      value={draft.email}
                      onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                      className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 font-mono text-xs text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[42px] w-full items-center justify-center rounded-md bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#041108] transition-colors hover:bg-[#4ADE80]"
                >
                  Save profile
                </button>
              </form>
            ) : (
              <div className="mt-6 space-y-5 border-t border-[#1D2C23] pt-5">
                <p className="text-sm leading-[1.65] text-[#B6C9BC]">{profile.bio}</p>

                <div>
                  <p className="font-mono text-xs text-[#8EA696]">Focus topics</p>
                  <p className="mt-1.5 font-mono text-xs leading-relaxed text-[#E6F2EA]">
                    {skillList.length > 0 ? skillList.join(' · ') : 'Add topics in Edit'}
                  </p>
                </div>

                {(externalLinks.length > 0 || profile.email) && (
                  <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[#1D2C23] pt-4 text-xs">
                    {externalLinks.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono font-medium text-[#4ADE80] hover:text-[#86EFAC]"
                      >
                        {link.label}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ))}
                    {profile.email && (
                      <a
                        href={`mailto:${profile.email}`}
                        className="font-mono text-[#B6C9BC] hover:text-[#4ADE80]"
                      >
                        {profile.email}
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: Personal File Uploads Vault */}
          <div className="flex flex-col gap-5 rounded-lg border border-[#1D2C23] bg-[#0D1410] p-6 sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#E6F2EA]">
                Personal uploads vault
              </h3>
              <p className="font-mono text-xs text-[#8EA696] tabular-nums">
                {uploads.length} {uploads.length === 1 ? 'file' : 'files'} · {formatBytes(totalStoredBytes)} stored locally
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="up-title" className="block text-xs font-medium text-[#B6C9BC]">
                  Label (optional)
                </label>
                <input
                  id="up-title"
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. Lab subnet map"
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="up-cat" className="block text-xs font-medium text-[#B6C9BC]">
                  Type
                </label>
                <select
                  id="up-cat"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as UploadCategory)}
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-xs text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                >
                  {(['Screenshot', 'Script', 'Report', 'Config', 'Other'] as UploadCategory[]).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="up-note" className="block text-xs font-medium text-[#B6C9BC]">
                  Short note (optional)
                </label>
                <input
                  id="up-note"
                  type="text"
                  value={uploadNote}
                  onChange={(e) => setUploadNote(e.target.value)}
                  placeholder="Context or target lab"
                  className="mt-1 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3 py-2 text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-md border border-dashed px-6 py-8 text-center transition-colors ${
                isDragging
                  ? 'border-[#4ADE80] bg-[#22C55E]/10'
                  : 'border-[#2B4033] bg-[#070B09]'
              }`}
            >
              <Upload className="h-6 w-6 text-[#4ADE80]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#E6F2EA]">
                Drop a file here or browse from your device
              </p>
              <p className="mt-1 text-xs text-[#8EA696]">
                Screenshots, scripts (.sh/.py), configs, Markdown, or PDFs · Max 2 MB per file (stored locally)
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#041108] transition-colors hover:bg-[#4ADE80]"
              >
                Choose file to upload
              </button>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>

            {uploadError && (
              <p className="text-xs font-medium text-[#FCA5A5]" role="alert">
                {uploadError}
              </p>
            )}
            {uploadSuccess && (
              <p className="font-mono text-xs text-[#4ADE80]" role="status">
                {uploadSuccess}
              </p>
            )}

            {uploads.length === 0 ? (
              <p className="rounded-md border border-[#1D2C23] bg-[#070B09] px-4 py-6 text-center text-xs text-[#8EA696]">
                No files uploaded yet. Add screenshots, scripts, or notes to keep them alongside your profile.
              </p>
            ) : (
              <ul className="divide-y divide-[#16221B] overflow-hidden rounded-md border border-[#1D2C23] bg-[#070B09]">
                {uploads.map((item) => {
                  const isImage = item.mimeType.startsWith('image/');
                  const canPreview = isImage || Boolean(item.textPreview);
                  const isOpen = previewId === item.id;
                  return (
                    <li key={item.id} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          {isImage ? (
                            <FileImage className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                          ) : item.textPreview ? (
                            <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                          ) : (
                            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                          )}

                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#E6F2EA]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#8EA696] tabular-nums">
                              {item.category} · {item.fileName} · {formatBytes(item.sizeBytes)} · {item.uploadedAt}
                            </p>
                            {item.note && (
                              <p className="mt-1 text-xs text-[#B6C9BC]">{item.note}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {canPreview && (
                            <button
                              type="button"
                              onClick={() => setPreviewId(isOpen ? null : item.id)}
                              aria-label={isOpen ? 'Hide preview' : 'Preview file'}
                              className={`flex h-8 w-8 items-center justify-center rounded-md hover:bg-[#111A15] ${
                                isOpen ? 'text-[#4ADE80]' : 'text-[#8EA696] hover:text-[#E6F2EA]'
                              }`}
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          <a
                            href={item.dataUrl}
                            download={item.fileName}
                            aria-label={`Download ${item.fileName}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[#8EA696] hover:bg-[#111A15] hover:text-[#4ADE80]"
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteUpload(item.id)}
                            aria-label={`Delete ${item.fileName}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-[#8EA696] hover:bg-[#111A15] hover:text-[#FCA5A5]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isOpen && isImage && (
                        <div className="mt-4 overflow-hidden rounded-md border border-[#1D2C23] bg-[#0D1410]">
                          <img
                            src={item.dataUrl}
                            alt={item.title}
                            className="max-h-72 w-full object-contain"
                          />
                        </div>
                      )}

                      {isOpen && !isImage && item.textPreview && (
                        <pre className="mt-4 max-h-60 overflow-auto rounded-md border border-[#1D2C23] bg-[#0D1410] p-4 font-mono text-xs leading-relaxed text-[#4ADE80]">
                          <code>{item.textPreview}</code>
                        </pre>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
