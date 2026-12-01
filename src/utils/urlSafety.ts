import net from 'node:net';

const PRIVATE_IPV4_CIDRS: Array<[number, number]> = [
  [0x00000000, 0xff000000], // 0.0.0.0/8
  [0x0a000000, 0xff000000], // 10.0.0.0/8
  [0x64400000, 0xffc00000], // 100.64.0.0/10 (CGNAT)
  [0x7f000000, 0xff000000], // 127.0.0.0/8 (loopback)
  [0xa9fe0000, 0xffff0000], // 169.254.0.0/16 (link-local / metadata)
  [0xac100000, 0xfff00000], // 172.16.0.0/12
  [0xc0000000, 0xffffff00], // 192.0.0.0/24
  [0xc0a80000, 0xffff0000], // 192.168.0.0/16
  [0xe0000000, 0xe0000000], // 224.0.0.0/3 (multicast / reserved)
];

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const val = Number(part);
    if (val < 0 || val > 255) return null;
    num = ((num << 8) | val) >>> 0;
  }
  return num;
}

export function isBlockedIpAddress(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '').split('%')[0].toLowerCase();
  const family = net.isIP(clean);
  if (family === 4) {
    const intVal = ipv4ToInt(clean);
    if (intVal === null) return true;
    return PRIVATE_IPV4_CIDRS.some(([network, mask]) => ((intVal & mask) >>> 0) === network);
  }
  if (family === 6) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('::ffff:')) {
      const mappedV4 = clean.slice(7);
      if (net.isIP(mappedV4) === 4) {
        return isBlockedIpAddress(mappedV4);
      }
    }
    if (/^(fc|fd)[0-9a-f]{2}:/i.test(clean)) return true; // Unique local fc00::/7
    if (/^fe[89ab][0-9a-f]:/i.test(clean)) return true; // Link-local fe80::/10
    if (clean.startsWith('ff')) return true; // Multicast
    return false;
  }
  return false;
}

export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === 'metadata.google.internal'
  ) {
    return true;
  }

  // Reject single-integer or hex/octal IPv4 obfuscation
  if (/^(0x[0-9a-f]+|\d+)$/i.test(lower)) {
    return true;
  }

  const stripped = lower.replace(/^\[|\]$/g, '');
  if (net.isIP(stripped) !== 0) {
    return isBlockedIpAddress(stripped);
  }

  return false;
}

export function validatePublicHttpUrl(
  rawUrl: string
): { ok: true; url: URL } | { ok: false; error: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || trimmed.length > 2048) {
    return { ok: false, error: 'URL is empty or exceeds maximum length.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Malformed URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http and https URLs are permitted.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Embedded credentials in URLs are not permitted.' };
  }

  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, error: 'Access to local or private network addresses is blocked.' };
  }

  return { ok: true, url: parsed };
}
