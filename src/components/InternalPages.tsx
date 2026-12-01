import React, { useState } from 'react';
import {
  Activity,
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  Folder,
  Globe,
  HardDrive,
  Info,
  KeyRound,
  Layers,
  Lock,
  MonitorDown,
  Palette,
  Plus,
  Puzzle,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { useBrowser } from '../context/BrowserContext';
import {
  NELITE_ENGINE,
  NELITE_INTERNAL_PAGES,
  NELITE_VERSION,
  SEARCH_ENGINES,
  evaluatePasswordStrength,
  formatBytes,
  resolveOmniboxInput,
  type SearchEngineId,
} from '../utils/browserLogic';
import { PWAInstallButton } from './PWAInstallButton';

export const InternalPages: React.FC<{ url: string }> = ({ url }) => {
  if (url.startsWith('nelite://settings')) return <SettingsPage />;
  if (url.startsWith('nelite://bookmarks')) return <BookmarksPage />;
  if (url.startsWith('nelite://history')) return <HistoryPage />;
  if (url.startsWith('nelite://downloads')) return <DownloadsPage />;
  if (url.startsWith('nelite://extensions')) return <ExtensionsPage />;
  if (url.startsWith('nelite://password-manager')) return <PasswordsPage />;
  if (url.startsWith('nelite://flags')) return <FlagsPage />;
  if (url.startsWith('nelite://tasks')) return <TaskManagerPage />;
  if (url.startsWith('nelite://apps')) return <AppsPage />;
  if (url.startsWith('nelite://version')) return <VersionPage />;
  return <ChromeUrlsPage />;
};

const SettingsPage: React.FC = () => {
  const {
    user,
    syncStatus,
    authError,
    signInWithGoogle,
    signOutUser,
    settings,
    updateSettings,
    resetSettings,
    setClearDataOpen,
    navigateCurrentTab,
  } = useBrowser();

  const [section, setSection] = useState('you');
  const navItems = [
    { id: 'you', label: 'You and Nelite', icon: UserCircle2 },
    { id: 'autofill', label: 'Autofill and passwords', icon: KeyRound },
    { id: 'privacy', label: 'Privacy and security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'search', label: 'Search engine', icon: Search },
    { id: 'default', label: 'Default & Offline PWA', icon: MonitorDown },
    { id: 'startup', label: 'On startup', icon: Globe },
    { id: 'system', label: 'System & Reset', icon: HardDrive },
    { id: 'about', label: 'About Nelite', icon: Info },
  ];

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center gap-2 px-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <Settings className="h-5 w-5 text-blue-600" />
          <h1 className="text-base font-bold">Settings</h1>
        </div>
        <nav className="mt-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  section === item.id
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 p-6 md:p-10 max-w-3xl">
        {section === 'you' && (
          <section className="space-y-6">
            <h2 className="text-xl font-semibold">You and Nelite</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              {user ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-full object-cover"
                      />
                    ) : (
                      <UserCircle2 className="h-11 w-11 text-slate-400" />
                    )}
                    <div>
                      <div className="font-semibold text-sm">{user.displayName || 'Google Account'}</div>
                      <div className="text-xs text-slate-500">{user.email}</div>
                      <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium capitalize">
                        Cloud SQL Sync: {syncStatus}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Turn off sync
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm">Sync your Nelite browser data</div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Sign in with Google via Firebase Auth to persist bookmarks, history, passwords, and flags to Cloud SQL.
                    </p>
                    {authError && <p className="mt-2 text-xs text-red-600">{authError}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Turn on sync (Google)
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {section === 'autofill' && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Autofill and passwords</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              <button
                type="button"
                onClick={() => navigateCurrentTab('nelite://password-manager', 'Password Manager')}
                className="flex w-full items-center justify-between p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <div>
                  <div className="text-sm font-medium">Nelite Password Manager</div>
                  <div className="text-xs text-slate-500">View, add, and audit saved site logins</div>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </section>
        )}

        {section === 'privacy' && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Privacy and security</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="flex items-center justify-between p-4">
                <div>
                  <div className="font-medium">Delete browsing data</div>
                  <div className="text-xs text-slate-500">Clear history, cached snapshots, and local storage</div>
                </div>
                <button
                  type="button"
                  onClick={() => setClearDataOpen(true)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Clear data
                </button>
              </div>

              <div className="p-4 space-y-2">
                <div className="font-medium">Safe Browsing protection level</div>
                <select
                  aria-label="Safe Browsing level"
                  value={settings.safeBrowsing}
                  onChange={(e) =>
                    updateSettings({ safeBrowsing: e.target.value as 'enhanced' | 'standard' | 'off' })
                  }
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
                >
                  <option value="enhanced">Enhanced protection (SSRF & Script Shield)</option>
                  <option value="standard">Standard protection</option>
                  <option value="off">No protection (not recommended)</option>
                </select>
              </div>

              <label className="flex items-center justify-between p-4 cursor-pointer">
                <div>
                  <div className="font-medium">Always use secure connections (HTTPS-First)</div>
                  <div className="text-xs text-slate-500">Upgrade HTTP addresses to HTTPS automatically</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.httpsOnly}
                  onChange={(e) => updateSettings({ httpsOnly: e.target.checked })}
                />
              </label>

              <label className="flex items-center justify-between p-4 cursor-pointer">
                <div>
                  <div className="font-medium">Block third-party cookies</div>
                  <div className="text-xs text-slate-500">Prevent cross-site tracking in sandboxed pages</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.blockThirdPartyCookies}
                  onChange={(e) => updateSettings({ blockThirdPartyCookies: e.target.checked })}
                />
              </label>

              <label className="flex items-center justify-between p-4 cursor-pointer">
                <div>
                  <div className="font-medium">Send &ldquo;Do Not Track&rdquo; request</div>
                  <div className="text-xs text-slate-500">Include privacy header on outgoing traffic</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.doNotTrack}
                  onChange={(e) => updateSettings({ doNotTrack: e.target.checked })}
                />
              </label>
            </div>
          </section>
        )}

        {section === 'appearance' && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Appearance</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="flex items-center justify-between p-4">
                <div>
                  <div className="font-medium">Browser theme</div>
                  <div className="text-xs text-slate-500">Choose Light, Dark, or follow system preference</div>
                </div>
                <select
                  aria-label="Theme mode"
                  value={settings.theme}
                  onChange={(e) =>
                    updateSettings({ theme: e.target.value as 'light' | 'dark' | 'system' })
                  }
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System default</option>
                </select>
              </div>

              <label className="flex items-center justify-between p-4 cursor-pointer">
                <span className="font-medium">Show bookmarks bar</span>
                <input
                  type="checkbox"
                  checked={settings.showBookmarksBar}
                  onChange={(e) => updateSettings({ showBookmarksBar: e.target.checked })}
                />
              </label>

              <label className="flex items-center justify-between p-4 cursor-pointer">
                <span className="font-medium">Show home button</span>
                <input
                  type="checkbox"
                  checked={settings.showHomeButton}
                  onChange={(e) => updateSettings({ showHomeButton: e.target.checked })}
                />
              </label>

              <div className="flex items-center justify-between p-4">
                <span className="font-medium">Default page zoom</span>
                <select
                  aria-label="Default page zoom"
                  value={settings.defaultZoom}
                  onChange={(e) => updateSettings({ defaultZoom: Number(e.target.value) })}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs tabular-nums"
                >
                  {[75, 90, 100, 110, 125, 150].map((z) => (
                    <option key={z} value={z}>
                      {z}%
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>
        )}

        {section === 'search' && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Search engine</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium">Search engine used in the address bar</div>
                  <div className="text-xs text-slate-500">Applies to Omnibox and New Tab searches</div>
                </div>
                <select
                  aria-label="Search engine"
                  value={settings.searchEngine}
                  onChange={(e) =>
                    updateSettings({ searchEngine: e.target.value as SearchEngineId })
                  }
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
                >
                  {Object.entries(SEARCH_ENGINES).map(([id, engine]) => (
                    <option key={id} value={id}>
                      {engine.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>
        )}

        {section === 'default' && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Default Browser &amp; Offline PWA</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <div className="text-sm font-semibold">Install Nelite as a Desktop / Mobile App</div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Powered by Workbox &amp; vite-plugin-pwa. Installs standalone window mode with offline precaching for internal tools, bookmarks, and Dino Runner.
                </p>
              </div>
              <PWAInstallButton variant="button" />
            </div>
          </section>
        )}

        {section === 'startup' && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">On startup</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-sm">
              {[
                { id: 'newtab', label: 'Open the New Tab page' },
                { id: 'continue', label: 'Continue where you left off' },
                { id: 'homepage', label: 'Open a specific homepage' },
              ].map((opt) => (
                <label key={opt.id} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="startupBehavior"
                    checked={settings.startupBehavior === opt.id}
                    onChange={() =>
                      updateSettings({
                        startupBehavior: opt.id as 'newtab' | 'continue' | 'homepage',
                      })
                    }
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </section>
        )}

        {section === 'system' && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">System &amp; Reset</h2>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <label className="flex items-center justify-between p-4 cursor-pointer">
                <div>
                  <div className="font-medium">Use hardware acceleration when available</div>
                  <div className="text-xs text-slate-500">GPU compositing for canvas and scrolling</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.hardwareAcceleration}
                  onChange={(e) => updateSettings({ hardwareAcceleration: e.target.checked })}
                />
              </label>
              <div className="flex items-center justify-between p-4">
                <div>
                  <div className="font-medium">Restore settings to their original defaults</div>
                  <div className="text-xs text-slate-500">Resets theme, search engine, and toolbar layout</div>
                </div>
                <button
                  type="button"
                  onClick={resetSettings}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Reset settings
                </button>
              </div>
            </div>
          </section>
        )}

        {section === 'about' && <VersionPage embedded />}
      </main>
    </div>
  );
};

const BookmarksPage: React.FC = () => {
  const { bookmarks, addBookmark, deleteBookmark, navigateCurrentTab, addDownload } = useBrowser();
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('All');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');

  const folders = ['All', ...Array.from(new Set(bookmarks.map((b) => b.folder)))];
  const filtered = bookmarks.filter((b) => {
    const matchesFolder = folder === 'All' || b.folder === folder;
    const matchesSearch =
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.url.toLowerCase().includes(search.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    const resolved = resolveOmniboxInput(url);
    addBookmark({
      title: title.trim(),
      url: resolved.url,
      folder: folder === 'All' ? 'Bookmarks Bar' : folder,
    });
    setTitle('');
    setUrl('');
  };

  const handleExport = () => {
    const json = JSON.stringify(bookmarks, null, 2);
    const filename = 'nelite-bookmarks.json';
    addDownload({ filename, url: 'nelite://bookmarks', mimeType: 'application/json', sizeBytes: json.length });
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Bookmark className="h-5 w-5 text-blue-600" />
            <h1 className="text-2xl font-bold">Bookmarks</h1>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bookmarks..."
              aria-label="Search bookmarks"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleExport}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Export JSON
            </button>
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-6 flex flex-wrap gap-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Bookmark title"
            aria-label="Bookmark title"
            className="flex-1 min-w-[160px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-blue-500"
          />
          <input
            type="text"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            aria-label="Bookmark URL"
            className="flex-1 min-w-[200px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add bookmark
          </button>
        </form>

        <div className="mt-6 flex gap-2 flex-wrap">
          {folders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolder(f)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                folder === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Folder className="h-3.5 w-3.5" />
              {f}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No bookmarks match your filter.
            </div>
          ) : (
            filtered.map((bm) => (
              <div key={bm.id} className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <button
                  type="button"
                  onClick={() => navigateCurrentTab(bm.url, bm.title)}
                  className="flex flex-1 items-center gap-3 min-w-0 text-left group"
                >
                  <Globe className="h-4 w-4 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 truncate">
                      {bm.title}
                    </div>
                    <div className="text-slate-400 truncate">{bm.url}</div>
                  </div>
                </button>
                <span className="text-slate-400 shrink-0 hidden sm:inline">{bm.folder}</span>
                <button
                  type="button"
                  onClick={() => deleteBookmark(bm.id)}
                  aria-label={`Delete bookmark ${bm.title}`}
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const HistoryPage: React.FC = () => {
  const { history, deleteHistoryItem, clearHistory, navigateCurrentTab } = useBrowser();
  const [search, setSearch] = useState('');

  const filtered = history.filter(
    (h) =>
      h.title.toLowerCase().includes(search.toLowerCase()) ||
      h.url.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-blue-600" />
            <h1 className="text-2xl font-bold">History</h1>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search history..."
              aria-label="Search history"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={clearHistory}
              className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100"
            >
              Clear browsing data
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Your browsing history is empty.
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 px-4 py-3 text-xs">
                <span className="w-20 font-mono tabular-nums text-slate-400 shrink-0">
                  {new Date(item.visitedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <button
                  type="button"
                  onClick={() => navigateCurrentTab(item.url, item.title)}
                  className="flex flex-1 items-center gap-2.5 min-w-0 text-left group"
                >
                  <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 truncate">
                    {item.title}
                  </span>
                  <span className="text-slate-400 truncate hidden sm:inline">— {item.url}</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteHistoryItem(item.id)}
                  aria-label={`Remove ${item.title} from history`}
                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const DownloadsPage: React.FC = () => {
  const { downloads, deleteDownload, addDownload } = useBrowser();
  const [search, setSearch] = useState('');

  const filtered = downloads.filter((d) =>
    d.filename.toLowerCase().includes(search.toLowerCase())
  );

  const handleSampleDiagnostic = () => {
    const report = JSON.stringify(
      { browser: 'Nelite', version: NELITE_VERSION, exportedAt: new Date().toISOString() },
      null,
      2
    );
    const filename = `nelite-diagnostics-${Date.now()}.json`;
    addDownload({
      filename,
      url: 'nelite://version',
      mimeType: 'application/json',
      sizeBytes: report.length,
    });
    const blob = new Blob([report], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Download className="h-5 w-5 text-blue-600" />
            <h1 className="text-2xl font-bold">Downloads</h1>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search downloads..."
              aria-label="Search downloads"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleSampleDiagnostic}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Export Diagnostics
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
              Files you download or save from Nelite appear here.
            </div>
          ) : (
            filtered.map((dl) => (
              <div
                key={dl.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                    {dl.filename}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-slate-500 tabular-nums">
                    <span className="truncate max-w-[260px]">{dl.url}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(dl.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize text-emerald-600 dark:text-emerald-400">
                      {dl.status}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDownload(dl.id)}
                  aria-label={`Remove download ${dl.filename}`}
                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const ExtensionsPage: React.FC = () => {
  const { extensions, toggleExtension, updateExtension } = useBrowser();
  const [devMode, setDevMode] = useState(false);

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Puzzle className="h-5 w-5 text-blue-600" />
            <h1 className="text-2xl font-bold">Extensions</h1>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <span>Developer mode</span>
            <input
              type="checkbox"
              checked={devMode}
              onChange={(e) => setDevMode(e.target.checked)}
            />
          </label>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {extensions.map((ext) => (
            <div
              key={ext.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">{ext.name}</h2>
                    <div className="mt-0.5 text-xs text-slate-400">
                      Version {ext.version} · {ext.category}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleExtension(ext.id)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors shrink-0 ${
                      ext.enabled
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {ext.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ext.description}
                </p>
                {devMode && (
                  <div className="mt-3 text-[11px] font-mono text-slate-400">
                    ID: {ext.id} · Permissions: {ext.permissions.join(', ')}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={ext.allowInIncognito}
                    onChange={(e) =>
                      updateExtension(ext.id, { allowInIncognito: e.target.checked })
                    }
                  />
                  <span>Allow in Incognito</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const PasswordsPage: React.FC = () => {
  const { passwords, addPassword, deletePassword } = useBrowser();
  const [siteUrl, setSiteUrl] = useState('');
  const [username, setUsername] = useState('');
  const [passwordValue, setPasswordValue] = useState('');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteUrl.trim() || !username.trim() || !passwordValue) return;
    addPassword({
      siteUrl: siteUrl.trim(),
      username: username.trim(),
      passwordValue,
    });
    setSiteUrl('');
    setUsername('');
    setPasswordValue('');
  };

  const handleCopy = async (id: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-2.5 pb-6 border-b border-slate-200 dark:border-slate-800">
          <KeyRound className="h-5 w-5 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold">Nelite Password Manager</h1>
            <p className="text-xs text-slate-500">
              Manage saved credentials and check password strength.
            </p>
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-6 grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            required
            value={siteUrl}
            onChange={(e) => setSiteUrl(e.target.value)}
            placeholder="Site (e.g. github.com)"
            aria-label="Site URL"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-blue-500"
          />
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username or email"
            aria-label="Username"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-blue-500"
          />
          <input
            type="password"
            required
            value={passwordValue}
            onChange={(e) => setPasswordValue(e.target.value)}
            placeholder="Password"
            aria-label="Password"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Save credential
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {passwords.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No saved passwords yet. Add a login above to store it in your Nelite vault.
            </div>
          ) : (
            passwords.map((pw) => {
              const strength = evaluatePasswordStrength(pw.passwordValue);
              const revealed = !!revealedIds[pw.id];
              return (
                <div key={pw.id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{pw.siteUrl}</div>
                    <div className="mt-0.5 text-slate-500">
                      {pw.username} · Strength:{' '}
                      <span
                        className={
                          strength.label === 'Strong'
                            ? 'text-emerald-600 font-medium'
                            : strength.label === 'Fair'
                            ? 'text-amber-600 font-medium'
                            : 'text-red-600 font-medium'
                        }
                      >
                        {strength.label}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded">
                      {revealed ? pw.passwordValue : '••••••••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [pw.id]: !prev[pw.id] }))
                      }
                      aria-label={revealed ? 'Hide password' : 'Show password'}
                      className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(pw.id, pw.passwordValue)}
                      aria-label="Copy password"
                      className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedId === pw.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePassword(pw.id)}
                      aria-label={`Delete login for ${pw.siteUrl}`}
                      className="rounded p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

const FlagsPage: React.FC = () => {
  const { flags, toggleFlag, resetFlags } = useBrowser();

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold">Experiments (nelite://flags)</h1>
              <p className="text-xs text-slate-500">
                Toggle experimental engine and interface capabilities.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetFlags}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset all
          </button>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {flags.map((flag) => (
            <div key={flag.id} className="flex items-center justify-between gap-6 p-4">
              <div>
                <div className="text-sm font-semibold">{flag.name}</div>
                <div className="mt-0.5 text-xs text-slate-500">{flag.description}</div>
                <div className="mt-1 text-[11px] font-mono text-slate-400">#{flag.id}</div>
              </div>
              <select
                aria-label={`Flag ${flag.name}`}
                value={flag.enabled ? 'enabled' : 'disabled'}
                onChange={() => toggleFlag(flag.id)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs font-medium"
              >
                <option value="enabled">Enabled</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const TaskManagerPage: React.FC = () => {
  const { tabs, extensions, closeTab, toggleExtension } = useBrowser();

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-2.5 pb-6 border-b border-slate-200 dark:border-slate-800">
          <Activity className="h-5 w-5 text-blue-600" />
          <h1 className="text-2xl font-bold">Nelite Task Manager</h1>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Task</th>
                <th className="px-4 py-3 font-medium text-right">Memory</th>
                <th className="px-4 py-3 font-medium text-right">CPU</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              <tr>
                <td className="px-4 py-3 font-medium">Browser Core (Nelite Main)</td>
                <td className="px-4 py-3 text-right font-mono">142.4 MB</td>
                <td className="px-4 py-3 text-right font-mono">1.2%</td>
                <td className="px-4 py-3 text-right text-slate-400">Protected</td>
              </tr>
              {tabs.map((t, idx) => (
                <tr key={t.id}>
                  <td className="px-4 py-3">
                    Tab: {t.title} {t.incognito ? '(Incognito)' : ''}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {(38.5 + idx * 14.2).toFixed(1)} MB
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {t.loading ? '8.4%' : '0.4%'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => closeTab(t.id)}
                      className="text-red-600 hover:underline font-medium"
                    >
                      End process
                    </button>
                  </td>
                </tr>
              ))}
              {extensions
                .filter((e) => e.enabled)
                .map((ext, idx) => (
                  <tr key={ext.id}>
                    <td className="px-4 py-3">Extension: {ext.name}</td>
                    <td className="px-4 py-3 text-right font-mono">
                      {(12.1 + idx * 4.7).toFixed(1)} MB
                    </td>
                    <td className="px-4 py-3 text-right font-mono">0.1%</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleExtension(ext.id)}
                        className="text-red-600 hover:underline font-medium"
                      >
                        Disable
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const AppsPage: React.FC = () => {
  const { navigateCurrentTab } = useBrowser();
  const apps = [
    { name: 'Bookmarks', url: 'nelite://bookmarks', desc: 'Manage saved folders and exports' },
    { name: 'Extensions', url: 'nelite://extensions', desc: 'Configure Shield & productivity tools' },
    { name: 'Passwords', url: 'nelite://password-manager', desc: 'Credential vault & strength audit' },
    { name: 'Dino Runner', url: 'nelite://dino', desc: 'Playable offline canvas game' },
    { name: 'Task Manager', url: 'nelite://tasks', desc: 'Inspect active tab & extension processes' },
    { name: 'Settings', url: 'nelite://settings', desc: 'Customize appearance, sync, and privacy' },
  ];

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-2.5 pb-6 border-b border-slate-200 dark:border-slate-800">
          <Layers className="h-5 w-5 text-blue-600" />
          <h1 className="text-2xl font-bold">Nelite Web Apps</h1>
        </div>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {apps.map((app) => (
            <button
              key={app.url}
              type="button"
              onClick={() => navigateCurrentTab(app.url, app.name)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left hover:border-blue-500 transition-colors"
            >
              <div className="font-semibold text-sm">{app.name}</div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{app.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const VersionPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const hasSw = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  return (
    <div className={embedded ? '' : 'min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10'}>
      <div className={embedded ? 'space-y-4' : 'mx-auto max-w-2xl space-y-6'}>
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="Nelite" className="h-12 w-12 rounded-xl" />
          <div>
            <h1 className="text-2xl font-bold">About Nelite</h1>
            <p className="text-xs text-slate-500">Nelite Web Browser · Offline PWA Edition</p>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          <div className="flex justify-between p-4">
            <span className="text-slate-500">Nelite Version</span>
            <span className="font-mono font-semibold">{NELITE_VERSION} (Official Build)</span>
          </div>
          <div className="flex justify-between p-4">
            <span className="text-slate-500">Rendering Engine</span>
            <span className="font-mono">{NELITE_ENGINE}</span>
          </div>
          <div className="flex justify-between p-4">
            <span className="text-slate-500">Offline Service Worker</span>
            <span className="font-medium">{hasSw ? 'Registered (vite-plugin-pwa)' : 'Unavailable'}</span>
          </div>
          <div className="flex justify-between p-4">
            <span className="text-slate-500">Cloud Sync Backend</span>
            <span className="font-medium">Firebase Auth + Cloud SQL PostgreSQL</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const ChromeUrlsPage: React.FC = () => {
  const { navigateCurrentTab } = useBrowser();
  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold">List of Nelite URLs</h1>
        <p className="mt-1 text-xs text-slate-500">
          Both <code className="font-mono">nelite://</code> and <code className="font-mono">chrome://</code> aliases work in the Omnibox.
        </p>
        <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          {NELITE_INTERNAL_PAGES.map((page) => (
            <button
              key={page.url}
              type="button"
              onClick={() => navigateCurrentTab(page.url, page.title)}
              className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <div>
                <div className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                  {page.url}
                </div>
                <div className="mt-0.5 text-slate-500">{page.description}</div>
              </div>
              <span className="text-slate-400 shrink-0">{page.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
