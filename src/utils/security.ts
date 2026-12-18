export type HeaderCheckStatus = 'Pass' | 'Warn' | 'Missing';

export interface HeaderAuditFinding {
  header: string;
  status: HeaderCheckStatus;
  value: string | null;
  recommendation: string;
  snippet: string;
}

export interface HeaderAuditResult {
  passedCount: number;
  warnCount: number;
  missingCount: number;
  totalChecks: number;
  grade: string;
  score: number;
  findings: HeaderAuditFinding[];
  leaks: { header: string; value: string; advice: string }[];
  hardenedConfig: string;
}

export function auditSecurityHeaders(raw: string): HeaderAuditResult {
  const map = new Map<string, string>();
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || /^HTTP\/\d/i.test(trimmed)) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const name = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim();
    if (name) map.set(name, val);
  }

  const findings: HeaderAuditFinding[] = [];

  // 1. HSTS
  const hsts = map.get('strict-transport-security') ?? null;
  if (!hsts) {
    findings.push({
      header: 'Strict-Transport-Security',
      status: 'Missing',
      value: null,
      recommendation: 'Enforce HTTPS with a minimum 1-year max-age and includeSubDomains.',
      snippet: 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload',
    });
  } else {
    const maxAgeMatch = hsts.match(/max-age=(\d+)/i);
    const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 0;
    const hasSubdomains = /includesubdomains/i.test(hsts);
    findings.push({
      header: 'Strict-Transport-Security',
      status: maxAge >= 31536000 && hasSubdomains ? 'Pass' : 'Warn',
      value: hsts,
      recommendation:
        maxAge >= 31536000 && hasSubdomains
          ? 'Strong HTTPS enforcement configured.'
          : 'Increase max-age to at least 31536000 (1 year) and add includeSubDomains.',
      snippet: 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload',
    });
  }

  // 2. CSP
  const csp = map.get('content-security-policy') ?? null;
  if (!csp) {
    findings.push({
      header: 'Content-Security-Policy',
      status: 'Missing',
      value: null,
      recommendation: 'Define explicit script, style, object, and frame-ancestors directives to mitigate XSS.',
      snippet: "Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'self'",
    });
  } else {
    const unsafeInline = /script-src[^;]*'unsafe-inline'/i.test(csp);
    const unsafeEval = /'unsafe-eval'/i.test(csp);
    findings.push({
      header: 'Content-Security-Policy',
      status: unsafeInline || unsafeEval ? 'Warn' : 'Pass',
      value: csp,
      recommendation:
        unsafeInline || unsafeEval
          ? "Avoid 'unsafe-inline' or 'unsafe-eval' in script-src; migrate to nonces or hashes."
          : 'CSP is present without unsafe inline script directives.',
      snippet: "Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'self'",
    });
  }

  // 3. X-Content-Type-Options
  const xcto = map.get('x-content-type-options') ?? null;
  findings.push({
    header: 'X-Content-Type-Options',
    status: !xcto ? 'Missing' : xcto.toLowerCase() === 'nosniff' ? 'Pass' : 'Warn',
    value: xcto,
    recommendation:
      xcto?.toLowerCase() === 'nosniff'
        ? 'MIME-sniffing protection is active.'
        : 'Set value to exactly nosniff to prevent browser MIME-type confusion.',
    snippet: 'X-Content-Type-Options: nosniff',
  });

  // 4. Frame protection (X-Frame-Options or CSP frame-ancestors)
  const xfo = map.get('x-frame-options') ?? null;
  const hasFrameAncestors = csp ? /frame-ancestors\s+/i.test(csp) : false;
  findings.push({
    header: 'X-Frame-Options',
    status:
      xfo && /^(DENY|SAMEORIGIN)$/i.test(xfo)
        ? 'Pass'
        : hasFrameAncestors
          ? 'Pass'
          : xfo
            ? 'Warn'
            : 'Missing',
    value: xfo ?? (hasFrameAncestors ? '(covered by CSP frame-ancestors)' : null),
    recommendation:
      xfo || hasFrameAncestors
        ? 'Clickjacking frame defense is active.'
        : 'Set X-Frame-Options: DENY (or SAMEORIGIN) alongside CSP frame-ancestors.',
    snippet: 'X-Frame-Options: DENY',
  });

  // 5. Referrer-Policy
  const refPol = map.get('referrer-policy') ?? null;
  const strictRefValues = [
    'no-referrer',
    'same-origin',
    'strict-origin',
    'strict-origin-when-cross-origin',
  ];
  findings.push({
    header: 'Referrer-Policy',
    status: !refPol
      ? 'Missing'
      : strictRefValues.includes(refPol.toLowerCase())
        ? 'Pass'
        : 'Warn',
    value: refPol,
    recommendation:
      refPol && strictRefValues.includes(refPol.toLowerCase())
        ? 'Cross-origin URL paths and query tokens are shielded.'
        : 'Switch to strict-origin-when-cross-origin or no-referrer.',
    snippet: 'Referrer-Policy: strict-origin-when-cross-origin',
  });

  // 6. Permissions-Policy
  const permPol = map.get('permissions-policy') ?? null;
  findings.push({
    header: 'Permissions-Policy',
    status: permPol ? 'Pass' : 'Missing',
    value: permPol,
    recommendation: permPol
      ? 'Browser hardware and sensor APIs are explicitly restricted.'
      : 'Disable unused browser capabilities such as camera, microphone, and geolocation.',
    snippet: 'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
  });

  // 7. Cross-Origin-Opener-Policy
  const coop = map.get('cross-origin-opener-policy') ?? null;
  findings.push({
    header: 'Cross-Origin-Opener-Policy',
    status: !coop
      ? 'Missing'
      : coop.toLowerCase() === 'same-origin' || coop.toLowerCase() === 'same-origin-allow-popups'
        ? 'Pass'
        : 'Warn',
    value: coop,
    recommendation: coop
      ? 'Top-level browsing context isolation is active.'
      : 'Add same-origin to isolate window objects from cross-origin popups.',
    snippet: 'Cross-Origin-Opener-Policy: same-origin',
  });

  // 8. Cross-Origin-Resource-Policy
  const corp = map.get('cross-origin-resource-policy') ?? null;
  findings.push({
    header: 'Cross-Origin-Resource-Policy',
    status: corp ? 'Pass' : 'Missing',
    value: corp,
    recommendation: corp
      ? 'Cross-origin resource embedding is governed explicitly.'
      : 'Set same-origin or same-site to reduce Spectre-class side-channel exposure.',
    snippet: 'Cross-Origin-Resource-Policy: same-origin',
  });

  // Check stack leaks
  const leaks: HeaderAuditResult['leaks'] = [];
  const server = map.get('server');
  if (server) {
    leaks.push({
      header: 'Server',
      value: server,
      advice: 'Remove or generalize the Server banner to avoid disclosing proxy software and patch level.',
    });
  }
  const poweredBy = map.get('x-powered-by');
  if (poweredBy) {
    leaks.push({
      header: 'X-Powered-By',
      value: poweredBy,
      advice: 'Disable X-Powered-By (e.g. app.disable("x-powered-by")) to hide framework fingerprints.',
    });
  }

  const passedCount = findings.filter((f) => f.status === 'Pass').length;
  const warnCount = findings.filter((f) => f.status === 'Warn').length;
  const missingCount = findings.filter((f) => f.status === 'Missing').length;
  const totalChecks = findings.length;
  const rawScore = ((passedCount * 1 + warnCount * 0.5) / totalChecks) * 100 - leaks.length * 4;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  let grade = 'F';
  if (score >= 95) grade = 'A+';
  else if (score >= 85) grade = 'A';
  else if (score >= 70) grade = 'B';
  else if (score >= 50) grade = 'C';
  else if (score >= 30) grade = 'D';

  const missingOrWarn = findings.filter((f) => f.status !== 'Pass').map((f) => f.snippet);
  const hardenedConfig =
    missingOrWarn.length > 0
      ? missingOrWarn.join('\n')
      : findings.map((f) => f.snippet).join('\n');

  return {
    passedCount,
    warnCount,
    missingCount,
    totalChecks,
    grade,
    score,
    findings,
    leaks,
    hardenedConfig,
  };
}

export async function computeDigest(
  algorithm: 'SHA-256' | 'SHA-384' | 'SHA-512',
  input: string
): Promise<{ hex: string; base64: string }> {
  const encoded = new TextEncoder().encode(input);
  const buffer = await crypto.subtle.digest(algorithm, encoded);
  const bytes = new Uint8Array(buffer);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return { hex, base64 };
}

export interface JwtDecodeResult {
  validFormat: boolean;
  error?: string;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  signaturePreview?: string;
  notes: { level: 'ok' | 'warn'; text: string }[];
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function decodeJwt(token: string): JwtDecodeResult {
  const cleaned = token.trim().replace(/^Bearer\s+/i, '');
  if (!cleaned) {
    return { validFormat: false, error: 'Paste a JWT token to inspect its header and claims.', notes: [] };
  }
  const parts = cleaned.split('.');
  if (parts.length !== 3) {
    return {
      validFormat: false,
      error: `Expected 3 dot-separated segments (header.payload.signature), received ${parts.length}.`,
      notes: [],
    };
  }

  try {
    const header = JSON.parse(decodeBase64Url(parts[0])) as Record<string, unknown>;
    const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
    const notes: JwtDecodeResult['notes'] = [];

    const alg = typeof header.alg === 'string' ? header.alg : '';
    if (!alg || alg.toLowerCase() === 'none') {
      notes.push({
        level: 'warn',
        text: 'Algorithm is "none" or missing. Unsigned tokens must never be accepted in production.',
      });
    } else if (/^HS/i.test(alg)) {
      notes.push({
        level: 'ok',
        text: `Symmetric signing algorithm (${alg}). Ensure the shared secret is >= 256 bits and rotated regularly.`,
      });
    } else if (/^(RS|ES|PS)/i.test(alg)) {
      notes.push({
        level: 'ok',
        text: `Asymmetric signing algorithm (${alg}). Supports isolated verification keys via JWKS.`,
      });
    } else {
      notes.push({
        level: 'warn',
        text: `Uncommon signing algorithm (${alg}). Verify explicit server-side allow-listing.`,
      });
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number') {
      const expDate = new Date(payload.exp * 1000);
      if (payload.exp < nowSec) {
        notes.push({ level: 'warn', text: `Token expired on ${expDate.toUTCString()}.` });
      } else {
        notes.push({ level: 'ok', text: `Token expires on ${expDate.toUTCString()}.` });
      }
    } else {
      notes.push({
        level: 'warn',
        text: 'Missing "exp" (expiration) claim. Short-lived tokens should always carry an expiry.',
      });
    }

    if (typeof payload.iat === 'number') {
      notes.push({
        level: 'ok',
        text: `Issued at ${new Date(payload.iat * 1000).toUTCString()}.`,
      });
    }

    notes.push({
      level: 'ok',
      text: 'Signature is not cryptographically verified in-browser; verify against your issuer JWKS server-side.',
    });

    return {
      validFormat: true,
      header,
      payload,
      signaturePreview: parts[2].slice(0, 28) + (parts[2].length > 28 ? '...' : ''),
      notes,
    };
  } catch {
    return {
      validFormat: false,
      error: 'Could not decode Base64URL JSON segments. Check for truncated characters.',
      notes: [],
    };
  }
}

export interface CidrResult {
  valid: boolean;
  error?: string;
  inputCidr: string;
  networkAddress: string;
  broadcastAddress: string;
  subnetMask: string;
  wildcardMask: string;
  firstUsable: string;
  lastUsable: string;
  totalAddresses: number;
  usableHosts: number;
  prefix: number;
  ipClass: string;
  scope: string;
}

function ipToInt(ip: string): number {
  return ip.split('.').reduce((acc, oct) => (acc << 8) + Number(oct), 0) >>> 0;
}

function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join('.');
}

export function calculateCidr(input: string): CidrResult {
  const empty: CidrResult = {
    valid: false,
    error: 'Enter an IPv4 CIDR block such as 10.24.0.0/22.',
    inputCidr: input,
    networkAddress: '-',
    broadcastAddress: '-',
    subnetMask: '-',
    wildcardMask: '-',
    firstUsable: '-',
    lastUsable: '-',
    totalAddresses: 0,
    usableHosts: 0,
    prefix: 0,
    ipClass: '-',
    scope: '-',
  };

  const match = input.trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
  if (!match) return empty;

  const ipStr = match[1];
  const prefix = Number(match[2]);
  const octets = ipStr.split('.').map(Number);

  if (octets.some((o) => Number.isNaN(o) || o < 0 || o > 255) || prefix < 0 || prefix > 32) {
    return { ...empty, error: 'Octets must be 0–255 and prefix length must be between /0 and /32.' };
  }

  const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcardInt = (~maskInt) >>> 0;
  const ipInt = ipToInt(ipStr);
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalAddresses = Math.pow(2, 32 - prefix);

  let usableHosts = Math.max(0, totalAddresses - 2);
  let firstUsable = networkInt + 1;
  let lastUsable = broadcastInt - 1;

  if (prefix === 32) {
    usableHosts = 1;
    firstUsable = networkInt;
    lastUsable = networkInt;
  } else if (prefix === 31) {
    usableHosts = 2;
    firstUsable = networkInt;
    lastUsable = broadcastInt;
  }

  const firstOctet = octets[0];
  let ipClass = 'Class A';
  if (firstOctet >= 128 && firstOctet <= 191) ipClass = 'Class B';
  else if (firstOctet >= 192 && firstOctet <= 223) ipClass = 'Class C';
  else if (firstOctet >= 224 && firstOctet <= 239) ipClass = 'Class D (Multicast)';
  else if (firstOctet >= 240) ipClass = 'Class E (Reserved)';

  let scope = 'Public routable space';
  if (
    octets[0] === 10 ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
  ) {
    scope = 'Private (RFC 1918)';
  } else if (octets[0] === 127) {
    scope = 'Loopback';
  } else if (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127) {
    scope = 'CGNAT (RFC 6598)';
  } else if (octets[0] === 169 && octets[1] === 254) {
    scope = 'Link-local';
  }

  return {
    valid: true,
    inputCidr: `${intToIp(networkInt)}/${prefix}`,
    networkAddress: intToIp(networkInt),
    broadcastAddress: intToIp(broadcastInt),
    subnetMask: intToIp(maskInt),
    wildcardMask: intToIp(wildcardInt),
    firstUsable: intToIp(firstUsable),
    lastUsable: intToIp(lastUsable),
    totalAddresses,
    usableHosts,
    prefix,
    ipClass,
    scope,
  };
}
