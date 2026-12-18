import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  ImagePlus,
  Maximize2,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  INITIAL_RESEARCH_POSTS,
  type CodeLanguage,
  type PostCategory,
  type PostScreenshot,
  type PostStage,
  type ResearchPost,
} from '../data/siteData';

const STORAGE_KEY = 'eufr4ncsec_research_posts_v1';
const MAX_SCREENSHOTS_PER_POST = 6;
const MAX_RAW_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_WIDTH = 1400;

const CATEGORIES: PostCategory[] = [
  'Lab Writeup',
  'CTF Note',
  'Code Snippet',
  'Tool Tip',
  'Reading Log',
];

const STAGES: PostStage[] = ['Beginner', 'Intermediate', 'In Progress'];

const LANGUAGES: CodeLanguage[] = ['bash', 'python', 'http', 'javascript', 'sql', 'text'];

function loadPosts(): ResearchPost[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed as ResearchPost[];
    }
  } catch {
    // Ignore storage read issues
  }
  return INITIAL_RESEARCH_POSTS;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Empty image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const scale = img.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve(compressed.length < rawUrl.length ? compressed : rawUrl);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

interface LightboxState {
  postTitle: string;
  items: PostScreenshot[];
  index: number;
}

export function FieldNotes() {
  const [posts, setPosts] = useState<ResearchPost[]>(loadPosts);
  const [composerOpen, setComposerOpen] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Composer fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PostCategory>('Lab Writeup');
  const [stage, setStage] = useState<PostStage>('Beginner');
  const [tagsInput, setTagsInput] = useState('web, lab, writeup');
  const [summary, setSummary] = useState('');
  const [language, setLanguage] = useState<CodeLanguage>('bash');
  const [code, setCode] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [screenshots, setScreenshots] = useState<PostScreenshot[]>([]);
  const [isDraggingImg, setIsDraggingImg] = useState(false);
  const [processingImg, setProcessingImg] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Filters & Lightbox
  const [activeCategory, setActiveCategory] = useState<'All' | PostCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const screenshotInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch {
      setFormError('Browser storage is full. Try fewer/smaller screenshots or export a JSON backup.');
    }
  }, [posts]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightbox((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length }
            : null
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...posts]
      .filter((post) => {
        if (activeCategory !== 'All' && post.category !== activeCategory) return false;
        if (!q) return true;
        return (
          post.title.toLowerCase().includes(q) ||
          post.summary.toLowerCase().includes(q) ||
          post.code.toLowerCase().includes(q) ||
          post.tags.some((t) => t.toLowerCase().includes(q)) ||
          (post.screenshots ?? []).some((s) => s.caption.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [posts, activeCategory, searchQuery]);

  const resetComposer = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Lab Writeup');
    setStage('Beginner');
    setTagsInput('');
    setSummary('');
    setLanguage('bash');
    setCode('');
    setReferenceUrl('');
    setScreenshots([]);
    setFormError('');
  };

  const attachImages = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    const remaining = MAX_SCREENSHOTS_PER_POST - screenshots.length;
    if (remaining <= 0) {
      setFormError(`You can attach up to ${MAX_SCREENSHOTS_PER_POST} lab screenshots per post.`);
      return;
    }

    setFormError('');
    setProcessingImg(true);

    try {
      const additions: PostScreenshot[] = [];
      for (const file of list.slice(0, remaining)) {
        if (!file.type.startsWith('image/')) {
          setFormError(`"${file.name}" is not an image file (PNG, JPG, WebP, or GIF).`);
          continue;
        }
        if (file.size > MAX_RAW_IMAGE_BYTES) {
          setFormError(`"${file.name}" is over 8 MB. Choose a smaller screenshot.`);
          continue;
        }
        const dataUrl = await compressImageToDataUrl(file);
        additions.push({
          id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          caption: '',
          dataUrl,
        });
      }
      if (additions.length > 0) {
        setScreenshots((prev) => [...prev, ...additions]);
      }
    } catch {
      setFormError('Could not process one or more screenshots.');
    } finally {
      setProcessingImg(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      void attachImages(e.target.files);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingImg(false);
    if (e.dataTransfer.files) {
      void attachImages(e.dataTransfer.files);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLFormElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const f = items[i].getAsFile();
        if (f) pastedFiles.push(f);
      }
    }
    if (pastedFiles.length > 0) {
      void attachImages(pastedFiles);
    }
  };

  const handleUpdateCaption = (id: string, caption: string) => {
    setScreenshots((prev) =>
      prev.map((item) => (item.id === id ? { ...item, caption } : item))
    );
  };

  const handleRemoveScreenshot = (id: string) => {
    setScreenshots((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Add a title before publishing your blog post.');
      return;
    }
    if (!summary.trim()) {
      setFormError('Write your blog notes or lab findings before publishing.');
      return;
    }
    if (referenceUrl.trim() && !/^https?:\/\//i.test(referenceUrl.trim())) {
      setFormError('Reference URL must start with http:// or https://');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean)
      .slice(0, 6);

    if (editingId) {
      setPosts((prev) =>
        prev.map((post) =>
          post.id === editingId
            ? {
                ...post,
                title: title.trim(),
                category,
                stage,
                tags: parsedTags,
                summary: summary.trim(),
                language,
                code: code.trimEnd(),
                referenceUrl: referenceUrl.trim(),
                screenshots,
              }
            : post
        )
      );
      setFeedback('Blog post updated.');
    } else {
      const nextPost: ResearchPost = {
        id: `post-${Date.now()}`,
        title: title.trim(),
        category,
        stage,
        tags: parsedTags,
        summary: summary.trim(),
        language,
        code: code.trimEnd(),
        referenceUrl: referenceUrl.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
        pinned: false,
        screenshots,
      };
      setPosts((prev) => [nextPost, ...prev]);
      setFeedback('Blog post & screenshots published locally.');
    }

    resetComposer();
    setTimeout(() => setFeedback(''), 2800);
  };

  const handleEdit = (post: ResearchPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setCategory(post.category);
    setStage(post.stage);
    setTagsInput(post.tags.join(', '));
    setSummary(post.summary);
    setLanguage(post.language);
    setCode(post.code);
    setReferenceUrl(post.referenceUrl);
    setScreenshots(post.screenshots ?? []);
    setFormError('');
    setComposerOpen(true);
    document.getElementById('notes')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDelete = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
    if (editingId === id) resetComposer();
  };

  const handleTogglePin = (id: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, pinned: !p.pinned } : p))
    );
  };

  const handleCopyCode = async (post: ResearchPost) => {
    if (!post.code) return;
    try {
      await navigator.clipboard.writeText(post.code);
      setCopiedPostId(post.id);
      setTimeout(() => setCopiedPostId(null), 1800);
    } catch {
      setCopiedPostId(null);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(posts, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eufr4ncsec-blog-posts.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetSamples = () => {
    setPosts(INITIAL_RESEARCH_POSTS);
    resetComposer();
  };

  return (
    <section
      id="notes"
      aria-labelledby="notes-heading"
      className="border-b border-[#1D2C23] bg-[#070B09] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2
              id="notes-heading"
              className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#E6F2EA]"
            >
              Blog &amp; lab writeup publisher
            </h2>
            <p className="mt-4 text-base leading-[1.65] text-[#B6C9BC]">
              Write your blog posts, drop in lab screenshots (or paste with Ctrl+V), add captions, and include runnable code snippets. Everything saves locally in your browser with JSON export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#041108] whitespace-nowrap transition-colors hover:bg-[#4ADE80]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {composerOpen ? 'Hide blog editor' : 'Write blog post'}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#1D2C23] bg-[#0D1410] px-3.5 py-2 text-xs font-medium text-[#E6F2EA] whitespace-nowrap transition-colors hover:border-[#4ADE80]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={handleResetSamples}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#1D2C23] bg-[#0D1410] px-3.5 py-2 text-xs font-medium text-[#8EA696] whitespace-nowrap transition-colors hover:border-[#4ADE80] hover:text-[#E6F2EA]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset samples
            </button>
          </div>
        </div>

        {composerOpen && (
          <form
            onSubmit={handlePublish}
            onPaste={handlePaste}
            className="terminal-glow mt-8 rounded-lg border border-[#243B2C] bg-[#0D1410] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1D2C23] pb-4">
              <h3 className="font-mono text-sm font-semibold text-[#4ADE80]">
                {editingId ? 'Edit blog post & screenshots' : 'Write a blog post / lab writeup'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetComposer}
                  className="inline-flex items-center gap-1 text-xs text-[#8EA696] hover:text-[#E6F2EA]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel edit
                </button>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <label
                  htmlFor="post-title"
                  className="block text-xs font-medium text-[#B6C9BC]"
                >
                  Blog title
                </label>
                <input
                  id="post-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Walkthrough: Bypassing weak CSP rules in my local lab"
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 text-sm text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="post-category"
                  className="block text-xs font-medium text-[#B6C9BC]"
                >
                  Category
                </label>
                <select
                  id="post-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PostCategory)}
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="post-stage"
                  className="block text-xs font-medium text-[#B6C9BC]"
                >
                  Research stage
                </label>
                <select
                  id="post-stage"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as PostStage)}
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-6">
                <label
                  htmlFor="post-tags"
                  className="block text-xs font-medium text-[#B6C9BC]"
                >
                  Tags (comma-separated)
                </label>
                <input
                  id="post-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="linux, wireshark, web, ctf"
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 font-mono text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-6">
                <label
                  htmlFor="post-url"
                  className="block text-xs font-medium text-[#B6C9BC]"
                >
                  Reference URL (optional)
                </label>
                <input
                  id="post-url"
                  type="url"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  placeholder="https://portswigger.net/web-security/..."
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 font-mono text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-7">
                <label
                  htmlFor="post-summary"
                  className="block text-xs font-medium text-[#B6C9BC]"
                >
                  Blog content / lab writeup
                </label>
                <textarea
                  id="post-summary"
                  rows={6}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Write out your steps, discoveries, mistakes, and takeaways from the lab..."
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] p-3.5 text-sm leading-relaxed text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="post-code"
                    className="block text-xs font-medium text-[#B6C9BC]"
                  >
                    Code or command snippet (optional)
                  </label>
                  <select
                    aria-label="Code snippet language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as CodeLanguage)}
                    className="rounded border border-[#24372B] bg-[#070B09] px-2 py-0.5 font-mono text-[11px] text-[#4ADE80] focus:border-[#4ADE80] focus:outline-none"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  id="post-code"
                  rows={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                  placeholder="Paste bash command, Python script, HTTP request, or query..."
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] p-3.5 font-mono text-xs leading-relaxed text-[#4ADE80] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              {/* Lab Screenshot Uploader */}
              <div className="lg:col-span-12">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#B6C9BC]">
                    Lab screenshots ({screenshots.length}/{MAX_SCREENSHOTS_PER_POST})
                  </span>
                  <span className="font-mono text-[11px] text-[#8EA696]">
                    Drag &amp; drop, browse, or paste (Ctrl+V) · Auto-compressed locally
                  </span>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImg(true);
                  }}
                  onDragLeave={() => setIsDraggingImg(false)}
                  onDrop={handleDrop}
                  className={`mt-2 flex flex-col items-center justify-center rounded-md border border-dashed px-6 py-6 text-center transition-colors ${
                    isDraggingImg
                      ? 'border-[#4ADE80] bg-[#22C55E]/10'
                      : 'border-[#2B4033] bg-[#070B09]'
                  }`}
                >
                  <ImagePlus className="h-6 w-6 text-[#4ADE80]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-[#E6F2EA]">
                    {processingImg
                      ? 'Optimizing screenshot...'
                      : 'Drop lab screenshots here'}
                  </p>
                  <p className="mt-1 text-xs text-[#8EA696]">
                    PNG, JPG, WebP, or GIF · Attach terminal proofs, Burp/Wireshark captures, or diagrams
                  </p>
                  <button
                    type="button"
                    disabled={processingImg || screenshots.length >= MAX_SCREENSHOTS_PER_POST}
                    onClick={() => screenshotInputRef.current?.click()}
                    className="mt-4 inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#243B2C] bg-[#0D1410] px-4 py-2 text-xs font-semibold text-[#4ADE80] transition-colors hover:border-[#4ADE80] hover:bg-[#111E16] disabled:opacity-50"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload lab screenshots
                  </button>
                  <input
                    ref={screenshotInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>

                {screenshots.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {screenshots.map((shot) => (
                      <div
                        key={shot.id}
                        className="overflow-hidden rounded-md border border-[#1D2C23] bg-[#070B09]"
                      >
                        <div className="relative h-36 w-full bg-[#0B120E]">
                          <img
                            src={shot.dataUrl}
                            alt={shot.caption || shot.fileName}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveScreenshot(shot.id)}
                            aria-label={`Remove ${shot.fileName}`}
                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-md bg-[#070B09]/90 text-[#E6F2EA] hover:bg-[#DC2626] hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="p-2.5">
                          <input
                            type="text"
                            aria-label={`Caption for ${shot.fileName}`}
                            value={shot.caption}
                            onChange={(e) => handleUpdateCaption(shot.id, e.target.value)}
                            placeholder="Add screenshot caption..."
                            className="w-full rounded border border-[#1D2C23] bg-[#0D1410] px-2.5 py-1.5 text-xs text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {formError && (
              <p className="mt-4 text-xs font-medium text-[#FCA5A5]" role="alert">
                {formError}
              </p>
            )}
            {feedback && (
              <p className="mt-4 font-mono text-xs font-medium text-[#4ADE80]" role="status">
                {feedback}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#1D2C23] pt-5">
              <p className="font-mono text-xs text-[#8EA696]">
                Stored locally in browser · {posts.length} published {posts.length === 1 ? 'post' : 'posts'}
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetComposer}
                  className="min-h-[40px] rounded-md border border-[#24372B] px-4 py-2 text-xs font-medium text-[#B6C9BC] hover:border-[#4ADE80] hover:text-[#E6F2EA]"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-md bg-[#22C55E] px-5 py-2 text-xs font-semibold text-[#041108] transition-colors hover:bg-[#4ADE80]"
                >
                  {editingId ? 'Save blog post' : 'Publish blog post'}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="mt-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#1D2C23] bg-[#0D1410] p-1">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#22C55E] font-semibold text-[#041108]'
                    : 'text-[#9DB4A5] hover:text-[#E6F2EA]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8574]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search blog posts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, tags, code..."
              className="w-full rounded-md border border-[#1D2C23] bg-[#0D1410] py-2 pl-9 pr-3 text-xs text-[#E6F2EA] placeholder-[#6B8574] focus:border-[#4ADE80] focus:outline-none"
            />
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="mt-8 rounded-lg border border-[#1D2C23] bg-[#0D1410] p-10 text-center">
            <p className="text-sm font-medium text-[#E6F2EA]">No matching blog posts</p>
            <p className="mt-1 text-xs text-[#8EA696]">
              Clear your search filter or write a new post with lab screenshots above.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {filteredPosts.map((post) => {
              const shots = post.screenshots ?? [];
              return (
                <article
                  key={post.id}
                  className="lab-card rounded-lg border border-[#1D2C23] bg-[#0D1410] p-6 transition-colors duration-200 hover:border-[#4ADE80]/45 sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xs text-[#8EA696]">
                        {post.pinned && (
                          <>
                            <span className="text-[#4ADE80]">Pinned</span>
                            <span aria-hidden="true" className="mx-2">·</span>
                          </>
                        )}
                        <span>{post.category}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span>{post.stage}</span>
                        <span aria-hidden="true" className="mx-2">·</span>
                        <span className="tabular-nums">{post.createdAt}</span>
                        {shots.length > 0 && (
                          <>
                            <span aria-hidden="true" className="mx-2">·</span>
                            <span className="text-[#4ADE80]">
                              {shots.length} {shots.length === 1 ? 'screenshot' : 'screenshots'}
                            </span>
                          </>
                        )}
                      </p>
                      <h3 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-[#E6F2EA]">
                        {post.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(post.id)}
                        aria-label={post.pinned ? 'Unpin post' : 'Pin post'}
                        className={`flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                          post.pinned
                            ? 'text-[#4ADE80] hover:bg-[#111A15]'
                            : 'text-[#8EA696] hover:bg-[#111A15] hover:text-[#E6F2EA]'
                        }`}
                      >
                        <Pin className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(post)}
                        aria-label="Edit post"
                        className="flex h-9 w-9 items-center justify-center rounded-md text-[#8EA696] hover:bg-[#111A15] hover:text-[#E6F2EA]"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        aria-label="Delete post"
                        className="flex h-9 w-9 items-center justify-center rounded-md text-[#8EA696] hover:bg-[#111A15] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 max-w-4xl whitespace-pre-wrap text-[15px] leading-[1.65] text-[#B6C9BC]">
                    {post.summary}
                  </p>

                  {shots.length > 0 && (
                    <div
                      className={`mt-5 grid grid-cols-1 gap-4 ${
                        shots.length === 1 ? 'sm:max-w-2xl' : 'sm:grid-cols-2 lg:grid-cols-3'
                      }`}
                    >
                      {shots.map((shot, idx) => (
                        <figure
                          key={shot.id}
                          className="group overflow-hidden rounded-md border border-[#1D2C23] bg-[#070B09]"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({ postTitle: post.title, items: shots, index: idx })
                            }
                            aria-label={`Expand ${shot.caption || shot.fileName}`}
                            className="relative block h-48 w-full overflow-hidden bg-[#0B120E]"
                          >
                            <img
                              src={shot.dataUrl}
                              alt={shot.caption || shot.fileName}
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            />
                            <span className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded bg-[#070B09]/85 text-[#4ADE80] opacity-0 transition-opacity group-hover:opacity-100">
                              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          </button>
                          {(shot.caption || shot.fileName) && (
                            <figcaption className="border-t border-[#1D2C23] px-3 py-2 font-mono text-[11px] text-[#8EA696]">
                              {shot.caption || shot.fileName}
                            </figcaption>
                          )}
                        </figure>
                      ))}
                    </div>
                  )}

                  {post.code && (
                    <div className="mt-5 overflow-hidden rounded-md border border-[#1D2C23] bg-[#070B09]">
                      <div className="flex items-center justify-between border-b border-[#1D2C23] px-4 py-2">
                        <span className="font-mono text-[11px] font-medium text-[#8EA696]">
                          {post.language}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(post)}
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#4ADE80] hover:text-[#86EFAC]"
                        >
                          {copiedPostId === post.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Copy snippet
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#4ADE80]">
                        <code>{post.code}</code>
                      </pre>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#1D2C23] pt-4 text-xs">
                    <p className="font-mono text-[#8EA696]">
                      {post.tags.length > 0 ? post.tags.join(' · ') : 'untagged'}
                    </p>
                    {post.referenceUrl && (
                      <a
                        href={post.referenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-[#4ADE80] hover:text-[#86EFAC]"
                      >
                        Reference link
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Screenshot Lightbox Viewer */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Screenshot viewer: ${lightbox.postTitle}`}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#243B2C] bg-[#070B09]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#1D2C23] px-5 py-3">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-[#E6F2EA]">
                  {lightbox.postTitle}
                </p>
                <p className="font-mono text-[11px] text-[#8EA696]">
                  {lightbox.items[lightbox.index].caption ||
                    lightbox.items[lightbox.index].fileName}{' '}
                  · {lightbox.index + 1} / {lightbox.items.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close screenshot viewer"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#E6F2EA] hover:bg-[#111A15]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center bg-[#040705] p-4">
              <img
                src={lightbox.items[lightbox.index].dataUrl}
                alt={
                  lightbox.items[lightbox.index].caption ||
                  lightbox.items[lightbox.index].fileName
                }
                className="max-h-[72vh] w-auto max-w-full rounded object-contain"
              />

              {lightbox.items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.items.length) % prev.items.length,
                            }
                          : null
                      )
                    }
                    aria-label="Previous screenshot"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-[#243B2C] bg-[#0D1410]/90 text-[#E6F2EA] hover:border-[#4ADE80] hover:text-[#4ADE80]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? { ...prev, index: (prev.index + 1) % prev.items.length }
                          : null
                      )
                    }
                    aria-label="Next screenshot"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-[#243B2C] bg-[#0D1410]/90 text-[#E6F2EA] hover:border-[#4ADE80] hover:text-[#4ADE80]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
