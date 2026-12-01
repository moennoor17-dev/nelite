import { registerSW } from 'virtual:pwa-register';
import { buildOfflineWebAppHtml, escapeHtml, sanitizeSlug } from '../utils/pwaArchive';

export interface PWAOfflineStatus {
  online: boolean;
  supported: boolean;
  swRegistered: boolean;
  swActive: boolean;
  cacheCount: number;
}

export interface PWACallbacks {
  onOfflineReady?: () => void;
  onNeedRefresh?: () => void;
  onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void;
  onRegisterError?: (error: unknown) => void;
}

let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let pwaInitialized = false;

export function initPWA(callbacks?: PWACallbacks): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || pwaInitialized) {
    return;
  }
  pwaInitialized = true;

  updateSWFn = registerSW({
    immediate: true,
    onOfflineReady() {
      callbacks?.onOfflineReady?.();
    },
    onNeedRefresh() {
      callbacks?.onNeedRefresh?.();
      if (updateSWFn) {
        void updateSWFn(true);
      }
    },
    onRegisteredSW(_swUrl, registration) {
      callbacks?.onRegistered?.(registration);
      if (registration) {
        setInterval(() => {
          void registration.update().catch(() => {});
        }, 60 * 60 * 1000);
      }
    },
    onRegisterError(error) {
      callbacks?.onRegisterError?.(error);
    },
  });
}

export async function getPWAOfflineStatus(): Promise<PWAOfflineStatus> {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const supported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  let swRegistered = false;
  let swActive = false;
  let cacheCount = 0;

  if (supported) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      swRegistered = registrations.length > 0;
      swActive = registrations.some((r) => Boolean(r.active)) || Boolean(navigator.serviceWorker.controller);
    } catch {
      // Ignore registration inspection errors in restricted contexts
    }
  }

  if (typeof caches !== 'undefined') {
    try {
      const keys = await caches.keys();
      cacheCount = keys.length;
    } catch {
      // Ignore cache API errors
    }
  }

  return {
    online,
    supported,
    swRegistered,
    swActive,
    cacheCount,
  };
}

function triggerFileBlobDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadOfflineWebApp(options?: {
  version?: string;
  bookmarkCount?: number;
}) {
  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const pkg = buildOfflineWebAppHtml({
    appName: 'Nelite Web Browser',
    version: options?.version,
    originUrl,
    bookmarkCount: options?.bookmarkCount,
  });
  triggerFileBlobDownload(pkg.filename, pkg.html, pkg.mimeType);
  return {
    filename: pkg.filename,
    url: `${originUrl}/manifest.webmanifest`,
    mimeType: pkg.mimeType,
    sizeBytes: pkg.sizeBytes,
  };
}

export function downloadPageSnapshot(title: string, url: string) {
  const slug = sanitizeSlug(title || 'nelite-page');
  const filename = `${slug}.html`;
  const safeTitle = escapeHtml(title || 'Nelite Page');
  const safeUrl = escapeHtml(url);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title></head><body style="font-family:system-ui,sans-serif;padding:32px;background:#0f172a;color:#f8fafc;"><h1>${safeTitle}</h1><p>Saved from Nelite Web Browser: <a style="color:#60a5fa;" href="${safeUrl}">${safeUrl}</a></p></body></html>`;
  const sizeBytes = new TextEncoder().encode(html).length;
  triggerFileBlobDownload(filename, html, 'text/html');
  return {
    filename,
    url,
    mimeType: 'text/html',
    sizeBytes,
  };
}
