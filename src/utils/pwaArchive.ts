export interface OfflineWebAppPackage {
  filename: string;
  html: string;
  mimeType: string;
  sizeBytes: number;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeSlug(input: string, fallback = 'nelite-page'): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function buildOfflineWebAppHtml(options: {
  appName?: string;
  version?: string;
  originUrl: string;
  bookmarkCount?: number;
  downloadedAt?: string;
}): OfflineWebAppPackage {
  const appName = escapeHtml(options.appName || 'Nelite Web Browser');
  const version = escapeHtml(options.version || '132.0.6834.83');
  const safeOrigin = options.originUrl.startsWith('http://') || options.originUrl.startsWith('https://')
    ? options.originUrl
    : 'http://localhost:3000';
  const escapedOrigin = escapeHtml(safeOrigin);
  const downloadedAt = escapeHtml(options.downloadedAt || new Date().toISOString());
  const bookmarkCount = Math.max(0, Math.floor(options.bookmarkCount ?? 0));

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${appName} — Offline Launcher</title>
    <style>
      body {
        margin: 0;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        background: #0f172a;
        color: #f8fafc;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }
      .shell {
        max-width: 560px;
        width: 100%;
        background: #111827;
        border: 1px solid #1e293b;
        border-radius: 16px;
        padding: 28px;
      }
      h1 {
        margin: 0 0 8px;
        font-size: 22px;
        font-weight: 600;
      }
      .meta {
        font-size: 12px;
        color: #94a3b8;
        margin-bottom: 18px;
      }
      p {
        font-size: 14px;
        line-height: 1.6;
        color: #cbd5e1;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin: 18px 0;
      }
      .tile {
        background: #0f172a;
        border: 1px solid #1e293b;
        border-radius: 10px;
        padding: 12px;
        font-size: 12px;
      }
      .tile strong {
        display: block;
        color: #f8fafc;
        margin-bottom: 4px;
      }
      .tile span {
        color: #94a3b8;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 20px;
      }
      a.btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 16px;
        border-radius: 8px;
        background: #2563eb;
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
      }
      a.btn.secondary {
        background: #1e293b;
        color: #e2e8f0;
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <h1>${appName}</h1>
      <div class="meta">Version ${version} &middot; Downloaded ${downloadedAt} &middot; ${bookmarkCount} saved bookmarks</div>
      <p>
        This offline web launcher opens your installed Nelite Web Browser instance. When opened in a Chromium-based browser, Nelite's Service Worker precaches internal pages, settings, password vault, bookmarks, and Dino Runner for offline access.
      </p>
      <div class="grid">
        <div class="tile"><strong>Ctrl+T / Ctrl+W</strong><span>New tab &amp; close tab</span></div>
        <div class="tile"><strong>Ctrl+L / Ctrl+F</strong><span>Omnibox &amp; find in page</span></div>
        <div class="tile"><strong>Ctrl+H / Ctrl+J</strong><span>History &amp; downloads</span></div>
        <div class="tile"><strong>nelite://dino</strong><span>Built-in offline runner</span></div>
      </div>
      <div class="actions">
        <a class="btn" href="${escapedOrigin}/">Launch Nelite Web Browser</a>
        <a class="btn secondary" href="${escapedOrigin}/manifest.webmanifest">View PWA Manifest</a>
      </div>
    </main>
  </body>
</html>`;

  const sizeBytes = new TextEncoder().encode(html).length;
  return {
    filename: 'nelite-web-browser.html',
    html,
    mimeType: 'text/html',
    sizeBytes,
  };
}
