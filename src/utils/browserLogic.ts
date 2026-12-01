export type SearchEngineId = 'google' | 'duckduckgo' | 'bing' | 'yahoo' | 'wikipedia' | 'nelite';

export interface HistoryNavEntry {
  url: string;
  title: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  favicon: string;
  loading: boolean;
  pinned: boolean;
  muted: boolean;
  incognito: boolean;
  groupId: string | null;
  historyStack: HistoryNavEntry[];
  historyIndex: number;
  zoom: number;
  readerMode: boolean;
  loadTimeMs?: number;
  statusCode?: number;
}

export interface TabGroup {
  id: string;
  title: string;
  color: 'blue' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';
  collapsed: boolean;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
  favicon: string;
  createdAt: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  favicon: string;
  visitCount: number;
  visitedAt: string;
}

export interface ExtensionItem {
  id: string;
  name: string;
  version: string;
  description: string;
  enabled: boolean;
  allowInIncognito: boolean;
  pinnedToToolbar: boolean;
  permissions: string[];
  category: 'privacy' | 'appearance' | 'developer' | 'productivity';
}

export interface BrowserFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

export interface PasswordItem {
  id: string;
  siteUrl: string;
  username: string;
  passwordValue: string;
  notes: string;
  updatedAt: string;
}

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  status: 'completed' | 'paused' | 'in_progress' | 'cancelled';
  createdAt: string;
}

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
}

export interface BrowserSettingsState {
  theme: 'light' | 'dark' | 'system';
  accentColor: string;
  searchEngine: SearchEngineId;
  wallpaper: 'alpine' | 'studio' | 'solid';
  showBookmarksBar: boolean;
  showHomeButton: boolean;
  startupBehavior: 'newtab' | 'continue' | 'homepage';
  homepageUrl: string;
  safeBrowsing: 'enhanced' | 'standard' | 'off';
  httpsOnly: boolean;
  blockThirdPartyCookies: boolean;
  doNotTrack: boolean;
  defaultZoom: number;
  fontSize: 'small' | 'medium' | 'large' | 'xlarge';
  hardwareAcceleration: boolean;
}

export interface OmniboxResolution {
  url: string;
  kind: 'internal' | 'web' | 'search';
  query?: string;
  blocked?: boolean;
}

export interface OmniboxSuggestion {
  id: string;
  label: string;
  sublabel: string;
  url: string;
  kind: 'internal' | 'bookmark' | 'history' | 'search';
}

export const NELITE_VERSION = '132.0.6834.83';
export const NELITE_ENGINE = 'Blink / V8 (Nelite Core)';

export const NELITE_INTERNAL_PAGES: Array<{
  url: string;
  title: string;
  description: string;
}> = [
  { url: 'nelite://newtab', title: 'New Tab', description: 'Start page with search, shortcuts, and workspace cards' },
  { url: 'nelite://settings', title: 'Settings', description: 'Appearance, search engine, privacy, sync, and system preferences' },
  { url: 'nelite://bookmarks', title: 'Bookmarks', description: 'Bookmark manager, folders, import and export' },
  { url: 'nelite://history', title: 'History', description: 'Searchable browsing history and clear data tools' },
  { url: 'nelite://downloads', title: 'Downloads', description: 'Downloaded files, saved page snapshots, and status' },
  { url: 'nelite://extensions', title: 'Extensions', description: 'Manage installed browser extensions and permissions' },
  { url: 'nelite://password-manager', title: 'Password Manager', description: 'Saved site credentials and password strength audit' },
  { url: 'nelite://flags', title: 'Experiments', description: 'Experimental browser flags and engine switches' },
  { url: 'nelite://dino', title: 'Dino Runner', description: 'Offline-ready classic runner game' },
  { url: 'nelite://tasks', title: 'Task Manager', description: 'Active tabs, extensions, and memory monitor' },
  { url: 'nelite://apps', title: 'Web Apps', description: 'Installed web applications and PWA quick launcher' },
  { url: 'nelite://version', title: 'About Nelite', description: 'Build version, engine capabilities, and PWA status' },
  { url: 'nelite://chrome-urls', title: 'Nelite URLs', description: 'Complete directory of internal browser pages' },
];

export const SEARCH_ENGINES: Record<
  SearchEngineId,
  { name: string; externalSearchUrl: (q: string) => string; domain: string }
> = {
  duckduckgo: {
    name: 'DuckDuckGo',
    externalSearchUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
    domain: 'duckduckgo.com',
  },
  google: {
    name: 'Google',
    externalSearchUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    domain: 'google.com',
  },
  bing: {
    name: 'Bing',
    externalSearchUrl: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
    domain: 'bing.com',
  },
  yahoo: {
    name: 'Yahoo',
    externalSearchUrl: (q) => `https://search.yahoo.com/search?p=${encodeURIComponent(q)}`,
    domain: 'search.yahoo.com',
  },
  wikipedia: {
    name: 'Wikipedia',
    externalSearchUrl: (q) => `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`,
    domain: 'en.wikipedia.org',
  },
  nelite: {
    name: 'Nelite Index',
    externalSearchUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
    domain: 'nelite.local',
  },
};

const DANGEROUS_SCHEMES = /^(javascript|vbscript|data|file):/i;

export function resolveOmniboxInput(
  rawInput: string,
  searchEngine: SearchEngineId = 'duckduckgo',
  httpsOnly = true
): OmniboxResolution {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return { url: 'nelite://newtab', kind: 'internal' };
  }

  if (DANGEROUS_SCHEMES.test(trimmed)) {
    return {
      url: 'nelite://newtab',
      kind: 'internal',
      blocked: true,
    };
  }

  // Map chrome:// or nelite:// URLs seamlessly
  if (/^(chrome|nelite):\/\//i.test(trimmed)) {
    const normalized = trimmed.replace(/^chrome:\/\//i, 'nelite://');
    return { url: normalized, kind: 'internal' };
  }

  // Explicit http(s):// URL
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (httpsOnly && parsed.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(parsed.hostname)) {
        parsed.protocol = 'https:';
      }
      return { url: parsed.toString(), kind: 'web' };
    } catch {
      return {
        url: `nelite://search?q=${encodeURIComponent(trimmed)}&engine=${searchEngine}`,
        kind: 'search',
        query: trimmed,
      };
    }
  }

  // Domain-like string without spaces (e.g. "en.wikipedia.org" or "example.com/path")
  if (!/\s/.test(trimmed) && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(trimmed)) {
    try {
      const candidate = new URL(`https://${trimmed}`);
      return { url: candidate.toString(), kind: 'web' };
    } catch {
      // Fallback to search
    }
  }

  return {
    url: `nelite://search?q=${encodeURIComponent(trimmed)}&engine=${searchEngine}`,
    kind: 'search',
    query: trimmed,
  };
}

export function extractDomainLabel(url: string): string {
  if (url.startsWith('nelite://')) {
    const page = NELITE_INTERNAL_PAGES.find((p) => url.startsWith(p.url));
    return page ? page.title : 'Nelite';
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function createBrowserTab(options?: Partial<BrowserTab>): BrowserTab {
  const url = options?.url ?? 'nelite://newtab';
  const title = options?.title ?? extractDomainLabel(url);
  return {
    id: options?.id ?? `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    url,
    favicon: options?.favicon ?? '',
    loading: options?.loading ?? false,
    pinned: options?.pinned ?? false,
    muted: options?.muted ?? false,
    incognito: options?.incognito ?? false,
    groupId: options?.groupId ?? null,
    historyStack: options?.historyStack ?? [{ url, title }],
    historyIndex: options?.historyIndex ?? 0,
    zoom: options?.zoom ?? 100,
    readerMode: options?.readerMode ?? false,
  };
}

export function navigateTab(tab: BrowserTab, nextUrl: string, nextTitle?: string): BrowserTab {
  const resolvedTitle = nextTitle || extractDomainLabel(nextUrl);
  const currentEntry = tab.historyStack[tab.historyIndex];
  if (currentEntry && currentEntry.url === nextUrl) {
    return {
      ...tab,
      url: nextUrl,
      title: resolvedTitle,
    };
  }

  const sliced = tab.historyStack.slice(0, tab.historyIndex + 1);
  const updatedStack = [...sliced, { url: nextUrl, title: resolvedTitle }];
  return {
    ...tab,
    url: nextUrl,
    title: resolvedTitle,
    historyStack: updatedStack,
    historyIndex: updatedStack.length - 1,
  };
}

export function canGoBack(tab: BrowserTab): boolean {
  return tab.historyIndex > 0;
}

export function canGoForward(tab: BrowserTab): boolean {
  return tab.historyIndex < tab.historyStack.length - 1;
}

export function goBackTab(tab: BrowserTab): BrowserTab {
  if (!canGoBack(tab)) return tab;
  const nextIndex = tab.historyIndex - 1;
  const entry = tab.historyStack[nextIndex];
  return {
    ...tab,
    historyIndex: nextIndex,
    url: entry.url,
    title: entry.title,
  };
}

export function goForwardTab(tab: BrowserTab): BrowserTab {
  if (!canGoForward(tab)) return tab;
  const nextIndex = tab.historyIndex + 1;
  const entry = tab.historyStack[nextIndex];
  return {
    ...tab,
    historyIndex: nextIndex,
    url: entry.url,
    title: entry.title,
  };
}

export function getOmniboxSuggestions(
  rawQuery: string,
  bookmarks: BookmarkItem[],
  history: HistoryItem[],
  searchEngine: SearchEngineId = 'duckduckgo'
): OmniboxSuggestion[] {
  const q = rawQuery.trim().toLowerCase();
  const results: OmniboxSuggestion[] = [];
  const seenUrls = new Set<string>();

  if (!q) {
    for (const b of bookmarks.slice(0, 4)) {
      results.push({
        id: `bm-${b.id}`,
        label: b.title,
        sublabel: b.url,
        url: b.url,
        kind: 'bookmark',
      });
      seenUrls.add(b.url);
    }
    for (const p of NELITE_INTERNAL_PAGES.slice(0, 4)) {
      if (!seenUrls.has(p.url)) {
        results.push({
          id: `int-${p.url}`,
          label: `Nelite ${p.title}`,
          sublabel: p.url,
          url: p.url,
          kind: 'internal',
        });
      }
    }
    return results;
  }

  for (const b of bookmarks) {
    if (b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q)) {
      if (!seenUrls.has(b.url)) {
        seenUrls.add(b.url);
        results.push({
          id: `bm-${b.id}`,
          label: b.title,
          sublabel: b.url,
          url: b.url,
          kind: 'bookmark',
        });
      }
    }
    if (results.length >= 4) break;
  }

  for (const h of history) {
    if (h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q)) {
      if (!seenUrls.has(h.url)) {
        seenUrls.add(h.url);
        results.push({
          id: `hist-${h.id}`,
          label: h.title,
          sublabel: h.url,
          url: h.url,
          kind: 'history',
        });
      }
    }
    if (results.length >= 7) break;
  }

  for (const p of NELITE_INTERNAL_PAGES) {
    const chromeAlias = p.url.replace('nelite://', 'chrome://');
    if (
      p.title.toLowerCase().includes(q) ||
      p.url.toLowerCase().includes(q) ||
      chromeAlias.toLowerCase().includes(q)
    ) {
      if (!seenUrls.has(p.url)) {
        seenUrls.add(p.url);
        results.push({
          id: `int-${p.url}`,
          label: `${p.title} (${p.url})`,
          sublabel: p.description,
          url: p.url,
          kind: 'internal',
        });
      }
    }
  }

  const engineName = SEARCH_ENGINES[searchEngine]?.name ?? 'Search';
  results.unshift({
    id: `search-${q}`,
    label: rawQuery.trim(),
    sublabel: `Search with ${engineName}`,
    url: resolveOmniboxInput(rawQuery, searchEngine).url,
    kind: 'search',
  });

  return results.slice(0, 8);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, exp);
  return `${val >= 10 || exp === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[exp]}`;
}

export function evaluatePasswordStrength(password: string): {
  score: number;
  label: 'Weak' | 'Fair' | 'Strong';
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score >= 4) return { score, label: 'Strong' };
  if (score >= 2) return { score, label: 'Fair' };
  return { score, label: 'Weak' };
}

export const DEFAULT_SETTINGS: BrowserSettingsState = {
  theme: 'light',
  accentColor: '#1d4ed8',
  searchEngine: 'duckduckgo',
  wallpaper: 'alpine',
  showBookmarksBar: true,
  showHomeButton: true,
  startupBehavior: 'newtab',
  homepageUrl: 'nelite://newtab',
  safeBrowsing: 'enhanced',
  httpsOnly: true,
  blockThirdPartyCookies: true,
  doNotTrack: true,
  defaultZoom: 100,
  fontSize: 'medium',
  hardwareAcceleration: true,
};

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-1',
    title: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Web_browser',
    folder: 'Bookmarks Bar',
    favicon: 'W',
    createdAt: '2026-11-26T00:00:00.000Z',
  },
  {
    id: 'bm-2',
    title: 'Example Domain',
    url: 'https://example.com',
    folder: 'Bookmarks Bar',
    favicon: 'E',
    createdAt: '2026-11-26T00:00:00.000Z',
  },
  {
    id: 'bm-3',
    title: 'Hacker News',
    url: 'https://news.ycombinator.com',
    folder: 'Bookmarks Bar',
    favicon: 'Y',
    createdAt: '2026-11-26T00:00:00.000Z',
  },
  {
    id: 'bm-4',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/en-US/docs/Web',
    folder: 'Bookmarks Bar',
    favicon: 'M',
    createdAt: '2026-11-26T00:00:00.000Z',
  },
  {
    id: 'bm-5',
    title: 'Dino Runner',
    url: 'nelite://dino',
    folder: 'Other Bookmarks',
    favicon: 'D',
    createdAt: '2026-11-26T00:00:00.000Z',
  },
];

export const DEFAULT_EXTENSIONS: ExtensionItem[] = [
  {
    id: 'ext-shield',
    name: 'Nelite Shield (Ad & Tracker Blocker)',
    version: '4.2.0',
    description: 'Blocks third-party trackers, intrusive banners, and known phishing endpoints in real time.',
    enabled: true,
    allowInIncognito: true,
    pinnedToToolbar: true,
    permissions: ['webRequest', 'declarativeNetRequest', 'storage'],
    category: 'privacy',
  },
  {
    id: 'ext-dark',
    name: 'Adaptive Dark Reader',
    version: '2.9.4',
    description: 'Applies high-contrast dark surfaces to bright web pages during late-night sessions.',
    enabled: false,
    allowInIncognito: true,
    pinnedToToolbar: true,
    permissions: ['activeTab', 'scripting'],
    category: 'appearance',
  },
  {
    id: 'ext-json',
    name: 'Structured JSON & DOM Inspector',
    version: '1.8.1',
    description: 'Pretty-prints API payloads and highlights semantic landmarks inside the active viewport.',
    enabled: true,
    allowInIncognito: false,
    pinnedToToolbar: false,
    permissions: ['activeTab'],
    category: 'developer',
  },
  {
    id: 'ext-reader',
    name: 'Clean Reader Distiller',
    version: '3.1.2',
    description: 'Strips sidebars and navigation clutter from articles for distraction-free reading.',
    enabled: true,
    allowInIncognito: true,
    pinnedToToolbar: true,
    permissions: ['activeTab', 'storage'],
    category: 'productivity',
  },
];

export const DEFAULT_FLAGS: BrowserFlag[] = [
  {
    id: 'enable-reader-mode',
    name: 'Nelite Reader Mode',
    description: 'Show distraction-free Reader View button in the Omnibox on article pages.',
    enabled: true,
  },
  {
    id: 'smooth-scrolling',
    name: 'Smooth Kinetic Scrolling',
    description: 'Interpolate wheel and trackpad scroll events across internal and proxied pages.',
    enabled: true,
  },
  {
    id: 'parallel-downloading',
    name: 'Parallel Downloading',
    description: 'Accelerate download jobs using concurrent stream chunks.',
    enabled: true,
  },
  {
    id: 'offline-page-cache',
    name: 'Workbox Offline Shell Cache',
    description: 'Cache browser UI, internal pages, and Dino Runner for offline launches.',
    enabled: true,
  },
  {
    id: 'tab-groups-collapse',
    name: 'Collapsible Tab Groups',
    description: 'Allow grouping open tabs by color and collapsing inactive workspace clusters.',
    enabled: true,
  },
];

export const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  { id: 'sc-1', title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Web_browser' },
  { id: 'sc-2', title: 'Hacker News', url: 'https://news.ycombinator.com' },
  { id: 'sc-3', title: 'MDN Docs', url: 'https://developer.mozilla.org/en-US/docs/Web' },
  { id: 'sc-4', title: 'Example.com', url: 'https://example.com' },
  { id: 'sc-5', title: 'Settings', url: 'nelite://settings' },
  { id: 'sc-6', title: 'Extensions', url: 'nelite://extensions' },
  { id: 'sc-7', title: 'Passwords', url: 'nelite://password-manager' },
  { id: 'sc-8', title: 'Dino Game', url: 'nelite://dino' },
];
