import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  type BookmarkItem,
  type BrowserFlag,
  type BrowserSettingsState,
  type BrowserTab,
  type DownloadItem,
  type ExtensionItem,
  type HistoryItem,
  type PasswordItem,
  type ShortcutItem,
  type TabGroup,
  DEFAULT_BOOKMARKS,
  DEFAULT_EXTENSIONS,
  DEFAULT_FLAGS,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  createBrowserTab,
  extractDomainLabel,
  goBackTab,
  goForwardTab,
  navigateTab,
} from '../utils/browserLogic';

export interface NetworkLogEntry {
  id: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  timestamp: string;
  type: 'document' | 'xhr' | 'internal';
}

export interface ConsoleLogEntry {
  id: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  timestamp: string;
}

interface BrowserContextValue {
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;

  tabs: BrowserTab[];
  activeTabId: string;
  activeTab: BrowserTab;
  closedTabs: BrowserTab[];
  tabGroups: TabGroup[];
  setActiveTabId: (id: string) => void;
  newTab: (url?: string, options?: { incognito?: boolean; groupId?: string | null }) => void;
  closeTab: (id: string) => void;
  reopenClosedTab: () => void;
  duplicateTab: (id: string) => void;
  togglePinTab: (id: string) => void;
  toggleMuteTab: (id: string) => void;
  setTabZoom: (id: string, deltaOrValue: number, absolute?: boolean) => void;
  toggleReaderMode: (id: string) => void;
  createTabGroup: (tabId: string, title: string, color: TabGroup['color']) => void;
  toggleGroupCollapse: (groupId: string) => void;
  navigateCurrentTab: (url: string, title?: string) => void;
  updateTabMetadata: (id: string, patch: Partial<BrowserTab>) => void;
  goBack: () => void;
  goForward: () => void;
  reloadTab: () => void;
  reloadNonce: number;

  settings: BrowserSettingsState;
  updateSettings: (patch: Partial<BrowserSettingsState>) => void;
  resetSettings: () => void;

  bookmarks: BookmarkItem[];
  addBookmark: (item: { title: string; url: string; folder?: string }) => void;
  deleteBookmark: (id: string) => void;
  isUrlBookmarked: (url: string) => boolean;

  history: HistoryItem[];
  recordVisit: (url: string, title: string) => void;
  deleteHistoryItem: (id: string) => void;
  clearHistory: () => void;

  extensions: ExtensionItem[];
  toggleExtension: (id: string) => void;
  updateExtension: (id: string, patch: Partial<ExtensionItem>) => void;

  flags: BrowserFlag[];
  toggleFlag: (id: string) => void;
  resetFlags: () => void;

  passwords: PasswordItem[];
  addPassword: (item: { siteUrl: string; username: string; passwordValue: string; notes?: string }) => void;
  deletePassword: (id: string) => void;

  downloads: DownloadItem[];
  addDownload: (item: { filename: string; url: string; mimeType?: string; sizeBytes?: number }) => void;
  deleteDownload: (id: string) => void;

  shortcuts: ShortcutItem[];
  addShortcut: (item: { title: string; url: string }) => void;
  deleteShortcut: (id: string) => void;

  devToolsOpen: boolean;
  setDevToolsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  devToolsTab: 'elements' | 'console' | 'network' | 'application';
  setDevToolsTab: React.Dispatch<React.SetStateAction<'elements' | 'console' | 'network' | 'application'>>;
  consoleLogs: ConsoleLogEntry[];
  addConsoleLog: (level: ConsoleLogEntry['level'], message: string) => void;
  clearConsoleLogs: () => void;
  networkLogs: NetworkLogEntry[];
  recordNetworkLog: (entry: Omit<NetworkLogEntry, 'id' | 'timestamp'>) => void;
  clearNetworkLogs: () => void;

  sidePanelOpen: boolean;
  setSidePanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  sidePanelTab: 'bookmarks' | 'history' | 'reading-list';
  setSidePanelTab: React.Dispatch<React.SetStateAction<'bookmarks' | 'history' | 'reading-list'>>;

  clearDataOpen: boolean;
  setClearDataOpen: React.Dispatch<React.SetStateAction<boolean>>;
  findBarOpen: boolean;
  setFindBarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  findQuery: string;
  setFindQuery: React.Dispatch<React.SetStateAction<string>>;
}

const BrowserContext = createContext<BrowserContextValue | null>(null);

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const SEED_HISTORY: HistoryItem[] = [
  {
    id: 'hist-seed-1',
    title: 'Web browser - Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Web_browser',
    favicon: 'W',
    visitCount: 3,
    visitedAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: 'hist-seed-2',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/en-US/docs/Web',
    favicon: 'M',
    visitCount: 2,
    visitedAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
  },
];

const SEED_DOWNLOADS: DownloadItem[] = [
  {
    id: 'dl-seed-1',
    filename: 'nelite-bookmarks-backup.json',
    url: 'nelite://bookmarks',
    mimeType: 'application/json',
    sizeBytes: 2480,
    status: 'completed',
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
];

export const BrowserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline'>('idle');
  const tokenRef = useRef<string | null>(null);

  const [settings, setSettings] = useState<BrowserSettingsState>(() =>
    readJsonStorage('nelite_settings', DEFAULT_SETTINGS)
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readJsonStorage('nelite_bookmarks', DEFAULT_BOOKMARKS)
  );
  const [history, setHistory] = useState<HistoryItem[]>(() =>
    readJsonStorage('nelite_history', SEED_HISTORY)
  );
  const [extensions, setExtensions] = useState<ExtensionItem[]>(() =>
    readJsonStorage('nelite_extensions', DEFAULT_EXTENSIONS)
  );
  const [flags, setFlags] = useState<BrowserFlag[]>(() =>
    readJsonStorage('nelite_flags', DEFAULT_FLAGS)
  );
  const [passwords, setPasswords] = useState<PasswordItem[]>(() =>
    readJsonStorage('nelite_passwords', [])
  );
  const [downloads, setDownloads] = useState<DownloadItem[]>(() =>
    readJsonStorage('nelite_downloads', SEED_DOWNLOADS)
  );
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(() =>
    readJsonStorage('nelite_shortcuts', DEFAULT_SHORTCUTS)
  );

  const initialTab = useMemo(
    () =>
      createBrowserTab({
        url: settings.startupBehavior === 'homepage' ? settings.homepageUrl : 'nelite://newtab',
        title: 'New Tab',
        zoom: settings.defaultZoom,
      }),
    []
  );

  const [tabs, setTabs] = useState<BrowserTab[]>(() => {
    const saved = readJsonStorage<BrowserTab[]>('nelite_session_tabs', []);
    if (settings.startupBehavior === 'continue' && saved.length > 0) {
      return saved;
    }
    return [initialTab];
  });
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0]?.id || initialTab.id);
  const [closedTabs, setClosedTabs] = useState<BrowserTab[]>([]);
  const [tabGroups, setTabGroups] = useState<TabGroup[]>([]);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [devToolsOpen, setDevToolsOpen] = useState(false);
  const [devToolsTab, setDevToolsTab] = useState<'elements' | 'console' | 'network' | 'application'>('elements');
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLogEntry[]>([
    {
      id: 'c-init',
      level: 'info',
      message: 'Nelite Core initialized. Workbox offline service worker ready.',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);
  const [networkLogs, setNetworkLogs] = useState<NetworkLogEntry[]>([]);

  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [sidePanelTab, setSidePanelTab] = useState<'bookmarks' | 'history' | 'reading-list'>('bookmarks');
  const [clearDataOpen, setClearDataOpen] = useState(false);
  const [findBarOpen, setFindBarOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  // Persist theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const isIncognito = activeTab?.incognito;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldDark =
      isIncognito || settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);

    if (shouldDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme, activeTab?.incognito]);

  // Persist local state
  useEffect(() => writeJsonStorage('nelite_settings', settings), [settings]);
  useEffect(() => writeJsonStorage('nelite_bookmarks', bookmarks), [bookmarks]);
  useEffect(() => writeJsonStorage('nelite_history', history), [history]);
  useEffect(() => writeJsonStorage('nelite_extensions', extensions), [extensions]);
  useEffect(() => writeJsonStorage('nelite_flags', flags), [flags]);
  useEffect(() => writeJsonStorage('nelite_passwords', passwords), [passwords]);
  useEffect(() => writeJsonStorage('nelite_downloads', downloads), [downloads]);
  useEffect(() => writeJsonStorage('nelite_shortcuts', shortcuts), [shortcuts]);
  useEffect(() => {
    const nonIncognito = tabs.filter((t) => !t.incognito);
    if (nonIncognito.length > 0) {
      writeJsonStorage('nelite_session_tabs', nonIncognito);
    }
  }, [tabs]);

  const addConsoleLog = useCallback((level: ConsoleLogEntry['level'], message: string) => {
    setConsoleLogs((prev) => [
      ...prev.slice(-99),
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        level,
        message,
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  }, []);

  const clearConsoleLogs = useCallback(() => setConsoleLogs([]), []);

  const recordNetworkLog = useCallback((entry: Omit<NetworkLogEntry, 'id' | 'timestamp'>) => {
    setNetworkLogs((prev) => [
      {
        ...entry,
        id: `net-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 79),
    ]);
  }, []);

  const clearNetworkLogs = useCallback(() => setNetworkLogs([]), []);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      const token = await auth.currentUser.getIdToken();
      tokenRef.current = token;
      return token;
    } catch {
      return null;
    }
  }, []);

  const authedFetch = useCallback(
    async (path: string, init?: RequestInit) => {
      const token = await getToken();
      if (!token) return null;
      return fetch(path, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(init?.headers || {}),
        },
      });
    },
    [getToken]
  );

  // Firebase Auth listener + Cloud SQL sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
        tokenRef.current = null;
        setSyncStatus('idle');
        return;
      }

      setSyncStatus('syncing');
      try {
        const token = await nextUser.getIdToken();
        tokenRef.current = token;
        const res = await fetch('/api/sync', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.settings) {
            setSettings((prev) => ({
              ...prev,
              theme: data.settings.theme ?? prev.theme,
              accentColor: data.settings.accentColor ?? prev.accentColor,
              searchEngine: data.settings.searchEngine ?? prev.searchEngine,
              wallpaper: data.settings.wallpaper ?? prev.wallpaper,
              showBookmarksBar: data.settings.showBookmarksBar ?? prev.showBookmarksBar,
              showHomeButton: data.settings.showHomeButton ?? prev.showHomeButton,
              startupBehavior: data.settings.startupBehavior ?? prev.startupBehavior,
              safeBrowsing: data.settings.safeBrowsing ?? prev.safeBrowsing,
              httpsOnly: data.settings.httpsOnly ?? prev.httpsOnly,
              blockThirdPartyCookies: data.settings.blockThirdPartyCookies ?? prev.blockThirdPartyCookies,
              doNotTrack: data.settings.doNotTrack ?? prev.doNotTrack,
              defaultZoom: data.settings.defaultZoom ?? prev.defaultZoom,
              fontSize: data.settings.fontSize ?? prev.fontSize,
            }));
            try {
              const parsedFlags = JSON.parse(data.settings.flagsJson || '{}');
              if (parsedFlags && typeof parsedFlags === 'object' && Object.keys(parsedFlags).length) {
                setFlags((prev) =>
                  prev.map((f) =>
                    typeof parsedFlags[f.id] === 'boolean' ? { ...f, enabled: parsedFlags[f.id] } : f
                  )
                );
              }
            } catch {
              // ignore
            }
          }
          if (Array.isArray(data.bookmarks) && data.bookmarks.length > 0) {
            setBookmarks(
              data.bookmarks.map((b: any) => ({
                id: String(b.id),
                title: b.title,
                url: b.url,
                folder: b.folder || 'Bookmarks Bar',
                favicon: b.favicon || '',
                createdAt: b.createdAt || new Date().toISOString(),
              }))
            );
          }
          if (Array.isArray(data.history) && data.history.length > 0) {
            setHistory(
              data.history.map((h: any) => ({
                id: String(h.id),
                title: h.title,
                url: h.url,
                favicon: h.favicon || '',
                visitCount: h.visitCount || 1,
                visitedAt: h.visitedAt || new Date().toISOString(),
              }))
            );
          }
          if (Array.isArray(data.passwords)) {
            setPasswords(
              data.passwords.map((p: any) => ({
                id: String(p.id),
                siteUrl: p.siteUrl,
                username: p.username,
                passwordValue: p.passwordValue,
                notes: p.notes || '',
                updatedAt: p.updatedAt || new Date().toISOString(),
              }))
            );
          }
          if (Array.isArray(data.downloads) && data.downloads.length > 0) {
            setDownloads(
              data.downloads.map((d: any) => ({
                id: String(d.id),
                filename: d.filename,
                url: d.url,
                mimeType: d.mimeType,
                sizeBytes: d.sizeBytes || 0,
                status: d.status || 'completed',
                createdAt: d.createdAt || new Date().toISOString(),
              }))
            );
          }
          setSyncStatus('synced');
          addConsoleLog('info', `Synced browser profile for ${nextUser.email || 'Google user'}.`);
        } else {
          setSyncStatus('offline');
        }
      } catch (err) {
        console.error('Profile sync error:', err);
        setSyncStatus('offline');
      }
    });
    return () => unsub();
  }, [addConsoleLog]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Google sign-in cancelled or failed.';
      setAuthError(msg);
      addConsoleLog('warn', `Auth sign-in notice: ${msg}`);
    }
  }, [addConsoleLog]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    tokenRef.current = null;
    setSyncStatus('idle');
  }, []);

  const recordVisit = useCallback(
    (url: string, title: string) => {
      if (!url || url === 'nelite://newtab' || activeTab?.incognito) return;
      const entry: HistoryItem = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: title || extractDomainLabel(url),
        url,
        favicon: extractDomainLabel(url).charAt(0).toUpperCase(),
        visitCount: 1,
        visitedAt: new Date().toISOString(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 250));

      if (auth.currentUser) {
        authedFetch('/api/history', {
          method: 'POST',
          body: JSON.stringify({ title: entry.title, url: entry.url, favicon: entry.favicon }),
        }).catch(() => {});
      }
    },
    [activeTab?.incognito, authedFetch]
  );

  const newTab = useCallback(
    (url = 'nelite://newtab', options?: { incognito?: boolean; groupId?: string | null }) => {
      const tab = createBrowserTab({
        url,
        incognito: options?.incognito ?? activeTab?.incognito ?? false,
        groupId: options?.groupId ?? null,
        zoom: settings.defaultZoom,
      });
      setTabs((prev) => [...prev, tab]);
      setActiveTabId(tab.id);
      if (url !== 'nelite://newtab') {
        recordVisit(url, tab.title);
      }
    },
    [activeTab?.incognito, recordVisit, settings.defaultZoom]
  );

  const closeTab = useCallback(
    (id: string) => {
      setTabs((prev) => {
        const target = prev.find((t) => t.id === id);
        if (target && !target.incognito) {
          setClosedTabs((c) => [target, ...c].slice(0, 15));
        }
        if (prev.length === 1) {
          const fresh = createBrowserTab({ zoom: settings.defaultZoom });
          setActiveTabId(fresh.id);
          return [fresh];
        }
        const idx = prev.findIndex((t) => t.id === id);
        const next = prev.filter((t) => t.id !== id);
        if (id === activeTabId) {
          const fallback = next[Math.max(0, idx - 1)] || next[0];
          setActiveTabId(fallback.id);
        }
        return next;
      });
    },
    [activeTabId, settings.defaultZoom]
  );

  const reopenClosedTab = useCallback(() => {
    setClosedTabs((prev) => {
      if (prev.length === 0) return prev;
      const [restored, ...rest] = prev;
      const freshIdTab = { ...restored, id: `tab-${Date.now()}` };
      setTabs((curr) => [...curr, freshIdTab]);
      setActiveTabId(freshIdTab.id);
      return rest;
    });
  }, []);

  const duplicateTab = useCallback((id: string) => {
    setTabs((prev) => {
      const source = prev.find((t) => t.id === id);
      if (!source) return prev;
      const dup = {
        ...source,
        id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pinned: false,
      };
      const idx = prev.findIndex((t) => t.id === id);
      const copy = [...prev];
      copy.splice(idx + 1, 0, dup);
      setActiveTabId(dup.id);
      return copy;
    });
  }, []);

  const togglePinTab = useCallback((id: string) => {
    setTabs((prev) => {
      const updated = prev.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t));
      return [...updated.filter((t) => t.pinned), ...updated.filter((t) => !t.pinned)];
    });
  }, []);

  const toggleMuteTab = useCallback((id: string) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, muted: !t.muted } : t)));
  }, []);

  const setTabZoom = useCallback((id: string, deltaOrValue: number, absolute = false) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = absolute ? deltaOrValue : t.zoom + deltaOrValue;
        return { ...t, zoom: Math.min(200, Math.max(50, next)) };
      })
    );
  }, []);

  const toggleReaderMode = useCallback((id: string) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, readerMode: !t.readerMode } : t)));
  }, []);

  const createTabGroup = useCallback((tabId: string, title: string, color: TabGroup['color']) => {
    const groupId = `grp-${Date.now()}`;
    setTabGroups((prev) => [...prev, { id: groupId, title: title || 'Workspace', color, collapsed: false }]);
    setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, groupId } : t)));
  }, []);

  const toggleGroupCollapse = useCallback((groupId: string) => {
    setTabGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, collapsed: !g.collapsed } : g))
    );
  }, []);

  const navigateCurrentTab = useCallback(
    (url: string, title?: string) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTabId ? navigateTab(t, url, title) : t))
      );
      recordVisit(url, title || extractDomainLabel(url));
    },
    [activeTabId, recordVisit]
  );

  const updateTabMetadata = useCallback((id: string, patch: Partial<BrowserTab>) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const goBack = useCallback(() => {
    setTabs((prev) => prev.map((t) => (t.id === activeTabId ? goBackTab(t) : t)));
  }, [activeTabId]);

  const goForward = useCallback(() => {
    setTabs((prev) => prev.map((t) => (t.id === activeTabId ? goForwardTab(t) : t)));
  }, [activeTabId]);

  const reloadTab = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<BrowserSettingsState>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (auth.currentUser) {
          authedFetch('/api/settings', {
            method: 'PUT',
            body: JSON.stringify(patch),
          }).catch(() => {});
        }
        return next;
      });
    },
    [authedFetch]
  );

  const resetSettings = useCallback(() => {
    updateSettings(DEFAULT_SETTINGS);
  }, [updateSettings]);

  const addBookmark = useCallback(
    (item: { title: string; url: string; folder?: string }) => {
      const favicon = extractDomainLabel(item.url).charAt(0).toUpperCase();
      setBookmarks((prev) => {
        if (prev.some((b) => b.url === item.url)) return prev;
        const created: BookmarkItem = {
          id: `bm-${Date.now()}`,
          title: item.title || extractDomainLabel(item.url),
          url: item.url,
          folder: item.folder || 'Bookmarks Bar',
          favicon,
          createdAt: new Date().toISOString(),
        };
        return [created, ...prev];
      });
      if (auth.currentUser) {
        authedFetch('/api/bookmarks', {
          method: 'POST',
          body: JSON.stringify({ ...item, favicon }),
        })
          .then((r) => (r?.ok ? r.json() : null))
          .then((saved) => {
            if (saved?.id) {
              setBookmarks((prev) =>
                prev.map((b) => (b.url === item.url ? { ...b, id: String(saved.id) } : b))
              );
            }
          })
          .catch(() => {});
      }
    },
    [authedFetch]
  );

  const deleteBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      if (auth.currentUser && /^\d+$/.test(id)) {
        authedFetch(`/api/bookmarks/${id}`, { method: 'DELETE' }).catch(() => {});
      }
    },
    [authedFetch]
  );

  const isUrlBookmarked = useCallback(
    (url: string) => bookmarks.some((b) => b.url === url),
    [bookmarks]
  );

  const deleteHistoryItem = useCallback(
    (id: string) => {
      setHistory((prev) => prev.filter((h) => h.id !== id));
      if (auth.currentUser && /^\d+$/.test(id)) {
        authedFetch(`/api/history/${id}`, { method: 'DELETE' }).catch(() => {});
      }
    },
    [authedFetch]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    if (auth.currentUser) {
      authedFetch('/api/history', { method: 'DELETE' }).catch(() => {});
    }
  }, [authedFetch]);

  const toggleExtension = useCallback((id: string) => {
    setExtensions((prev) =>
      prev.map((ext) => (ext.id === id ? { ...ext, enabled: !ext.enabled } : ext))
    );
  }, []);

  const updateExtension = useCallback((id: string, patch: Partial<ExtensionItem>) => {
    setExtensions((prev) => prev.map((ext) => (ext.id === id ? { ...ext, ...patch } : ext)));
  }, []);

  const toggleFlag = useCallback(
    (id: string) => {
      setFlags((prev) => {
        const next = prev.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f));
        if (auth.currentUser) {
          const map = Object.fromEntries(next.map((f) => [f.id, f.enabled]));
          authedFetch('/api/settings', {
            method: 'PUT',
            body: JSON.stringify({ flagsJson: JSON.stringify(map) }),
          }).catch(() => {});
        }
        return next;
      });
    },
    [authedFetch]
  );

  const resetFlags = useCallback(() => {
    setFlags(DEFAULT_FLAGS);
  }, []);

  const addPassword = useCallback(
    (item: { siteUrl: string; username: string; passwordValue: string; notes?: string }) => {
      const tempId = `pw-${Date.now()}`;
      setPasswords((prev) => [
        {
          id: tempId,
          siteUrl: item.siteUrl,
          username: item.username,
          passwordValue: item.passwordValue,
          notes: item.notes || '',
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      if (auth.currentUser) {
        authedFetch('/api/passwords', {
          method: 'POST',
          body: JSON.stringify(item),
        })
          .then((r) => (r?.ok ? r.json() : null))
          .then((saved) => {
            if (saved?.id) {
              setPasswords((prev) =>
                prev.map((p) => (p.id === tempId ? { ...p, id: String(saved.id) } : p))
              );
            }
          })
          .catch(() => {});
      }
    },
    [authedFetch]
  );

  const deletePassword = useCallback(
    (id: string) => {
      setPasswords((prev) => prev.filter((p) => p.id !== id));
      if (auth.currentUser && /^\d+$/.test(id)) {
        authedFetch(`/api/passwords/${id}`, { method: 'DELETE' }).catch(() => {});
      }
    },
    [authedFetch]
  );

  const addDownload = useCallback(
    (item: { filename: string; url: string; mimeType?: string; sizeBytes?: number }) => {
      const tempId = `dl-${Date.now()}`;
      setDownloads((prev) => [
        {
          id: tempId,
          filename: item.filename,
          url: item.url,
          mimeType: item.mimeType || 'application/octet-stream',
          sizeBytes: item.sizeBytes || 0,
          status: 'completed',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      if (auth.currentUser) {
        authedFetch('/api/downloads', {
          method: 'POST',
          body: JSON.stringify(item),
        })
          .then((r) => (r?.ok ? r.json() : null))
          .then((saved) => {
            if (saved?.id) {
              setDownloads((prev) =>
                prev.map((d) => (d.id === tempId ? { ...d, id: String(saved.id) } : d))
              );
            }
          })
          .catch(() => {});
      }
    },
    [authedFetch]
  );

  const deleteDownload = useCallback(
    (id: string) => {
      setDownloads((prev) => prev.filter((d) => d.id !== id));
      if (auth.currentUser && /^\d+$/.test(id)) {
        authedFetch(`/api/downloads/${id}`, { method: 'DELETE' }).catch(() => {});
      }
    },
    [authedFetch]
  );

  const addShortcut = useCallback((item: { title: string; url: string }) => {
    setShortcuts((prev) => [
      ...prev,
      { id: `sc-${Date.now()}`, title: item.title, url: item.url },
    ]);
  }, []);

  const deleteShortcut = useCallback((id: string) => {
    setShortcuts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return (
    <BrowserContext.Provider
      value={{
        user,
        authLoading,
        authError,
        syncStatus,
        signInWithGoogle,
        signOutUser,
        tabs,
        activeTabId,
        activeTab,
        closedTabs,
        tabGroups,
        setActiveTabId,
        newTab,
        closeTab,
        reopenClosedTab,
        duplicateTab,
        togglePinTab,
        toggleMuteTab,
        setTabZoom,
        toggleReaderMode,
        createTabGroup,
        toggleGroupCollapse,
        navigateCurrentTab,
        updateTabMetadata,
        goBack,
        goForward,
        reloadTab,
        reloadNonce,
        settings,
        updateSettings,
        resetSettings,
        bookmarks,
        addBookmark,
        deleteBookmark,
        isUrlBookmarked,
        history,
        recordVisit,
        deleteHistoryItem,
        clearHistory,
        extensions,
        toggleExtension,
        updateExtension,
        flags,
        toggleFlag,
        resetFlags,
        passwords,
        addPassword,
        deletePassword,
        downloads,
        addDownload,
        deleteDownload,
        shortcuts,
        addShortcut,
        deleteShortcut,
        devToolsOpen,
        setDevToolsOpen,
        devToolsTab,
        setDevToolsTab,
        consoleLogs,
        addConsoleLog,
        clearConsoleLogs,
        networkLogs,
        recordNetworkLog,
        clearNetworkLogs,
        sidePanelOpen,
        setSidePanelOpen,
        sidePanelTab,
        setSidePanelTab,
        clearDataOpen,
        setClearDataOpen,
        findBarOpen,
        setFindBarOpen,
        findQuery,
        setFindQuery,
      }}
    >
      {children}
    </BrowserContext.Provider>
  );
};

export function useBrowser() {
  const ctx = useContext(BrowserContext);
  if (!ctx) throw new Error('useBrowser must be used inside BrowserProvider');
  return ctx;
}
