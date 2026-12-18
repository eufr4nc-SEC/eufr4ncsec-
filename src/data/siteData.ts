export const IMAGES = {
  heroDesk: '/src/assets/images/hero_hacker_desk_1797635446185.jpg',
  networkRack: '/src/assets/images/lab_network_rack_1797635446231.jpg',
  terminalLaptop: '/src/assets/images/lab_terminal_laptop_1797635444458.jpg',
} as const;

export interface HighlightMetric {
  value: string;
  label: string;
  context: string;
}

export const PROOF_METRICS: HighlightMetric[] = [
  {
    value: 'In Training',
    label: 'Researcher focus',
    context: 'Web security, Linux, CTFs, and AppSec',
  },
  {
    value: '4 Tools',
    label: 'Local security workbench',
    context: 'Headers, hash/JWT, CIDR, checklist',
  },
  {
    value: 'Live Posts',
    label: 'Built-in research log',
    context: 'Publish writeups, notes & code snippets',
  },
  {
    value: '0 Uploads',
    label: 'Client-side privacy',
    context: 'All data stays in browser localStorage',
  },
];

export interface FocusArea {
  index: string;
  title: string;
  category: string;
  summary: string;
  points: string[];
  span: 'wide' | 'narrow';
  image?: string;
  imageAlt?: string;
}

export const CAPABILITIES: FocusArea[] = [
  {
    index: '01.',
    title: 'Web Recon & HTTP Hardening',
    category: 'Application Security',
    summary:
      'Testing response headers, Content Security Policies, cookies, and authentication flows on authorized lab targets to understand how misconfigurations expose apps.',
    points: [
      'Auditing CSP, HSTS, COOP, and frame-ancestors protections',
      'Tracing XSS, CSRF, and open redirect failure patterns',
      'Documenting fixes alongside reproducible curl checks',
    ],
    span: 'wide',
    image: IMAGES.networkRack,
    imageAlt:
      'Dark network switch rack and patch panel with neat black ethernet cables and green status LEDs.',
  },
  {
    index: '02.',
    title: 'Auth, Keys & Cryptography',
    category: 'Identity & Secrets',
    summary:
      'Learning practical authentication hygiene—FIDO2 keys, JWT claim validation, token scopes, and verifying file integrity with SHA digests.',
    points: [
      'Checking JWT signing algorithms and expiration windows',
      'Verifying downloads and build artifacts with SHA-256/384/512',
      'Replacing static secrets with short-lived tokens',
    ],
    span: 'narrow',
    image: IMAGES.terminalLaptop,
    imageAlt:
      'Matte black Linux laptop running green monospace terminal output and packet listings on a dark desk.',
  },
  {
    index: '03.',
    title: 'Linux, Networking & Subnets',
    category: 'Infrastructure Labs',
    summary:
      'Building clean virtual labs with segmented IPv4 subnets, strict firewall defaults, key-only SSH, and reproducible hardening notes.',
    points: [
      'Planning non-overlapping CIDR blocks for lab tiers',
      'Monitoring listening ports and minimizing exposed services',
      'Practicing privilege escalation defense and log review',
    ],
    span: 'narrow',
  },
  {
    index: '04.',
    title: 'CTF Notes & Disclosure Habits',
    category: 'Research Process',
    summary:
      'Writing down what worked, what failed, and every useful command so each lab or capture-the-flag box turns into permanent reference material.',
    points: [
      'Structured writeup template with tags and runnable code',
      'Exportable local JSON backup of every published entry',
      'Clear responsible-disclosure workflow for real findings',
    ],
    span: 'wide',
  },
];

export type PostCategory =
  | 'Lab Writeup'
  | 'CTF Note'
  | 'Code Snippet'
  | 'Tool Tip'
  | 'Reading Log';

export type PostStage = 'Beginner' | 'Intermediate' | 'In Progress';

export type CodeLanguage = 'bash' | 'python' | 'http' | 'javascript' | 'sql' | 'text';

export interface PostScreenshot {
  id: string;
  fileName: string;
  caption: string;
  dataUrl: string;
}

export interface ResearchPost {
  id: string;
  title: string;
  category: PostCategory;
  stage: PostStage;
  tags: string[];
  summary: string;
  code: string;
  language: CodeLanguage;
  referenceUrl: string;
  createdAt: string;
  pinned: boolean;
  screenshots?: PostScreenshot[];
}

export const INITIAL_RESEARCH_POSTS: ResearchPost[] = [
  {
    id: 'post-http-header-check',
    title: 'Quick curl check for HTTP security headers on lab apps',
    category: 'Lab Writeup',
    stage: 'Beginner',
    tags: ['http', 'headers', 'csp', 'recon'],
    summary:
      'Before running any heavy scanner on a target I built, I grab raw response headers with curl and paste them into the Header Auditor tab below. Checking HSTS, CSP, X-Content-Type-Options, and leaked Server banners catches easy baseline issues in seconds.',
    language: 'bash',
    code: `# Fetch headers only, following redirects
curl -sSIL https://lab.eufr4ncsec.com | grep -iE '^(HTTP/|strict-transport|content-security|x-frame|x-content-type|referrer-policy|permissions-policy|server|x-powered-by)'`,
    referenceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers',
    createdAt: '2026-12-16',
    pinned: true,
  },
  {
    id: 'post-python-log-triage',
    title: 'Counting repeated SSH auth failures in Python',
    category: 'Code Snippet',
    stage: 'Beginner',
    tags: ['python', 'linux', 'blue-team', 'logs'],
    summary:
      'Simple standard-library script I wrote while practicing log triage on a local Ubuntu VM. It extracts source IPv4 addresses from Failed password lines and prints the top noisy hosts without needing external packages.',
    language: 'python',
    code: `import re
from collections import Counter

pattern = re.compile(r"Failed password .* from (\\d+\\.\\d+\\.\\d+\\.\\d+)")
counts = Counter()

with open("/var/log/auth.log", "r", errors="ignore") as fh:
    for line in fh:
        match = pattern.search(line)
        if match:
            counts[match.group(1)] += 1

for ip, total in counts.most_common(10):
    print(f"{ip:<16} {total} failed attempts")`,
    referenceUrl: '',
    createdAt: '2026-12-12',
    pinned: false,
  },
  {
    id: 'post-jwt-alg-notes',
    title: 'JWT audit checklist from recent CTF web challenges',
    category: 'CTF Note',
    stage: 'Intermediate',
    tags: ['jwt', 'auth', 'ctf', 'web'],
    summary:
      'Notes from working through token-based auth boxes: always inspect the decoded header and payload claims before guessing secrets. Check whether exp is missing, verify aud/iss scope, and confirm the server refuses alg: none.',
    language: 'http',
    code: `Authorization: Bearer <header.payload.signature>

# Things to inspect locally in Hash & JWT tab:
# 1. header.alg   -> reject "none", check RS256 vs HS256 confusion
# 2. payload.exp  -> short TTL enforced?
# 3. payload.role -> never trust client-editable claims without sig check`,
    referenceUrl: 'https://portswigger.net/web-security/jwt',
    createdAt: '2026-12-08',
    pinned: false,
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  topic: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'local-privacy',
    topic: 'Privacy',
    question:
      'Do the eufr4ncsec.com tools send my tokens, hashes, or headers to a server?',
    answer:
      'No. Every calculation in the eufr4ncsec.com workbench—SHA-256 hashing via the Web Crypto API, JWT claim decoding, HTTP header auditing, and CIDR subnet math—runs entirely inside your browser with zero network transmission.',
  },
  {
    id: 'http-headers',
    topic: 'Web Hardening',
    question: 'Which HTTP security headers matter most for production web apps?',
    answer:
      'Start with Strict-Transport-Security (HSTS), Content-Security-Policy (CSP), X-Content-Type-Options set to nosniff, Referrer-Policy, Permissions-Policy, and frame protections via CSP frame-ancestors or X-Frame-Options. Adding Cross-Origin-Opener-Policy isolates browsing contexts.',
  },
  {
    id: 'zero-trust',
    topic: 'Identity',
    question: 'How is zero-trust access different from a traditional VPN?',
    answer:
      'A traditional VPN grants broad network-level trust after a single login. Zero-trust verifies every individual request using identity, device posture, and least-privilege rules before allowing access to a specific app or service.',
  },
  {
    id: 'personal-vps',
    topic: 'Operations',
    question: 'What should I check first when hardening a personal server or side project?',
    answer:
      'Disable password SSH logins in favor of key-based authentication, enable automatic security updates and a strict firewall, enforce HTTPS with HSTS, separate secrets out of Git repositories, and verify backups can actually be restored.',
  },
];

export interface HeaderPreset {
  id: string;
  label: string;
  description: string;
  raw: string;
}

export const HEADER_PRESETS: HeaderPreset[] = [
  {
    id: 'strict',
    label: 'Strict Production',
    description: 'Hardened baseline for modern web apps and APIs',
    raw: `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin`,
  },
  {
    id: 'partial',
    label: 'Basic Nginx',
    description: 'Common mid-tier setup with missing isolation headers',
    raw: `Server: nginx/1.24.0
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
Strict-Transport-Security: max-age=31536000
Referrer-Policy: no-referrer-when-downgrade`,
  },
  {
    id: 'vulnerable',
    label: 'Default App Server',
    description: 'Unprotected response revealing stack version headers',
    raw: `Server: Express
X-Powered-By: Express
Content-Type: text/html; charset=utf-8
Cache-Control: public, max-age=3600`,
  },
];

export const SAMPLE_JWT =
  'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImV1ZnI0bmNzZWMtMjAyNi0wMSJ9.eyJzdWIiOiJ1c3JfOWM0ZjFhMjgiLCJuYW1lIjoiZXVmcjRuY3NlYyIsInJvbGUiOiJyZXNlYXJjaGVyIiwiaXNzIjoiaHR0cHM6Ly9hdXRoLmV1ZnI0bmNzZWMuY29tIiwiYXVkIjoiYXBpLmV1ZnI0bmNzZWMuY29tIiwiaWF0IjoxNzY2MDk1MjAwLCJleHAiOjE3OTk2MzEyMDB9.c2lnbmF0dXJlLXByZXZpZXctb25seS1ub3QtYS1yZWFsLXJzMjU2LXNpZ25hdHVyZQ';

export interface ChecklistItem {
  id: string;
  category: 'Identity' | 'Cloud' | 'Network' | 'Application';
  priority: 'Critical' | 'High' | 'Standard';
  title: string;
  detail: string;
  defaultDone: boolean;
}

export const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'id-fido2',
    category: 'Identity',
    priority: 'Critical',
    title: 'Enforce phishing-resistant MFA (FIDO2 / passkeys) on primary accounts',
    detail: 'Protect email, GitHub, DNS registrar, password manager, and cloud billing consoles.',
    defaultDone: true,
  },
  {
    id: 'id-ssh',
    category: 'Identity',
    priority: 'High',
    title: 'Disable SSH password auth and require Ed25519 keys',
    detail: 'Remove root password login and keep separate SSH keys per device or environment.',
    defaultDone: true,
  },
  {
    id: 'id-static-keys',
    category: 'Identity',
    priority: 'Critical',
    title: 'Rotate or replace long-lived API keys with short-lived tokens',
    detail: 'Avoid storing raw cloud credentials in local dotfiles or CI environment variables.',
    defaultDone: false,
  },
  {
    id: 'cloud-buckets',
    category: 'Cloud',
    priority: 'Critical',
    title: 'Block public access on object storage buckets by default',
    detail: 'Enable account-level public access blocks and require HTTPS-only transport.',
    defaultDone: true,
  },
  {
    id: 'cloud-logs',
    category: 'Cloud',
    priority: 'High',
    title: 'Enable audit logging and login alerts for key services',
    detail: 'Track privilege changes, new SSH keys, and unexpected billing or region activity.',
    defaultDone: false,
  },
  {
    id: 'cloud-backups',
    category: 'Cloud',
    priority: 'High',
    title: 'Maintain encrypted off-site backups and test restores',
    detail: 'Verify critical databases and configuration files can be recovered cleanly.',
    defaultDone: false,
  },
  {
    id: 'net-egress',
    category: 'Network',
    priority: 'High',
    title: 'Keep databases and admin panels off public ports',
    detail: 'Bind internal services to loopback, private subnets, or zero-trust tunnels.',
    defaultDone: true,
  },
  {
    id: 'net-tls',
    category: 'Network',
    priority: 'Critical',
    title: 'Enforce TLS 1.2+ with HSTS across every public domain',
    detail: 'Automate certificate renewal and remove legacy TLS 1.0/1.1 protocols.',
    defaultDone: true,
  },
  {
    id: 'net-fw',
    category: 'Network',
    priority: 'Standard',
    title: 'Configure firewall rules and rate limiting on login endpoints',
    detail: 'Deny inbound traffic by default and allow only required HTTP/HTTPS or SSH ports.',
    defaultDone: false,
  },
  {
    id: 'app-csp',
    category: 'Application',
    priority: 'High',
    title: 'Deploy Content-Security-Policy and strict HTTP security headers',
    detail: 'Audit CSP, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy before launch.',
    defaultDone: false,
  },
  {
    id: 'app-secrets',
    category: 'Application',
    priority: 'Critical',
    title: 'Enable pre-commit secret scanning and Git push protection',
    detail: 'Catch .env files, tokens, and private keys before they reach commit history.',
    defaultDone: true,
  },
  {
    id: 'app-deps',
    category: 'Application',
    priority: 'Standard',
    title: 'Pin dependencies and review vulnerability advisories weekly',
    detail: 'Upgrade exposed packages promptly and remove unused libraries from production builds.',
    defaultDone: false,
  },
];
