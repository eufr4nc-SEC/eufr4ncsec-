import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';

interface ContactDraft {
  name: string;
  email: string;
  topic: string;
  message: string;
  submittedAt: string;
}

const STORAGE_KEY = 'eufr4ncsec_contact_submission_v1';

const TOPICS = [
  'Feedback on a writeup',
  'Lab / CTF collaboration',
  'Responsible disclosure',
  'Tool idea or bug report',
  'General message',
];

function loadSavedSubmission(): ContactDraft | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ContactDraft) : null;
  } catch {
    return null;
  }
}

export function ContactSection() {
  const [saved, setSaved] = useState<ContactDraft | null>(loadSavedSubmission);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; message?: string } = {};

    if (!name.trim()) nextErrors.name = 'Please enter your name.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (message.trim().length < 10) {
      nextErrors.message = 'Please include a short description (at least 10 characters).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const record: ContactDraft = {
      name: name.trim(),
      email: email.trim(),
      topic,
      message: message.trim(),
      submittedAt: new Date().toISOString(),
    };
    setSaved(record);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage errors
    }
  };

  const handleReset = () => {
    setSaved(null);
    setName('');
    setEmail('');
    setMessage('');
    setErrors({});
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="bg-[#0A100D] py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-5">
          <h2
            id="contact-heading"
            className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#E6F2EA]"
          >
            Connect or share lab feedback
          </h2>
          <p className="mt-4 text-[15px] leading-[1.65] text-[#B6C9BC]">
            I am always learning—send corrections on a writeup, trade CTF tips, suggest a new browser tool, or say hello.
          </p>

          <div className="mt-8 border-t border-[#1D2C23] pt-6">
            <p className="text-xs font-medium text-[#8EA696]">Direct email</p>
            <a
              href="mailto:security@eufr4ncsec.com"
              className="mt-2 inline-flex items-center gap-2 font-mono text-sm font-medium text-[#4ADE80] hover:text-[#86EFAC]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              security@eufr4ncsec.com
            </a>
            <p className="mt-4 text-xs leading-relaxed text-[#8EA696]">
              Drafts save locally in your browser so you can review or open them in your email client.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#1D2C23] bg-[#0D1410] p-7 sm:p-8 lg:col-span-7">
          {saved ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#E6F2EA]">
                    Message draft saved locally
                  </h3>
                  <p className="mt-1 text-sm text-[#B6C9BC]">
                    Thanks, {saved.name}. Your note about{' '}
                    <span className="font-medium text-[#E6F2EA]">{saved.topic}</span> is ready to send.
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-[#1D2C23] rounded-md border border-[#1D2C23] bg-[#070B09] text-sm">
                <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
                  <dt className="text-[#8EA696]">Reply-to</dt>
                  <dd className="font-mono text-[#4ADE80]">{saved.email}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 px-4 py-3">
                  <dt className="text-[#8EA696]">Topic</dt>
                  <dd className="text-[#E6F2EA]">{saved.topic}</dd>
                </div>
                <div className="px-4 py-3">
                  <dt className="text-[#8EA696]">Message</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-[#E6F2EA]">
                    {saved.message}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={`mailto:security@eufr4ncsec.com?subject=${encodeURIComponent(
                    `[${saved.topic}] Message from ${saved.name}`
                  )}&body=${encodeURIComponent(`${saved.message}\n\n— ${saved.name} (${saved.email})`)}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#22C55E] px-5 py-2.5 text-sm font-semibold text-[#041108] transition-colors hover:bg-[#4ADE80]"
                >
                  Open in email client
                </a>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[44px] items-center border-b border-[#4ADE80]/45 text-sm font-medium text-[#E6F2EA] hover:border-[#4ADE80]"
                >
                  Write another note
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-sm font-medium text-[#E6F2EA]"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 text-sm text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-medium text-[#E6F2EA]"
                  >
                    Email address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 text-sm text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-topic"
                  className="block text-sm font-medium text-[#E6F2EA]"
                >
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 text-sm text-[#E6F2EA] focus:border-[#4ADE80] focus:outline-none"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-sm font-medium text-[#E6F2EA]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share context about a lab note, CTF box, or security question..."
                  className="mt-1.5 w-full rounded-md border border-[#24372B] bg-[#070B09] px-3.5 py-2.5 text-sm text-[#E6F2EA] placeholder-[#5F7668] focus:border-[#4ADE80] focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                    {errors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#22C55E] px-6 py-2.5 text-sm font-semibold text-[#041108] transition-colors hover:bg-[#4ADE80]"
              >
                Save &amp; prepare message
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
