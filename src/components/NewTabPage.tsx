import React, { useState } from 'react';
import {
  Bookmark,
  EyeOff,
  Gamepad2,
  Globe,
  KeyRound,
  Palette,
  Plus,
  Puzzle,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useBrowser } from '../context/BrowserContext';
import {
  SEARCH_ENGINES,
  extractDomainLabel,
  resolveOmniboxInput,
  type SearchEngineId,
} from '../utils/browserLogic';

const WALLPAPERS: Record<'alpine' | 'studio' | 'solid', { label: string; src?: string }> = {
  alpine: {
    label: 'Alpine Dusk',
    src: '/src/assets/images/nelite_wallpaper_alpine_1795689781213.jpg',
  },
  studio: {
    label: 'Warm Travertine',
    src: '/src/assets/images/nelite_wallpaper_studio_1795689781107.jpg',
  },
  solid: {
    label: 'Clean Canvas',
  },
};

export const NewTabPage: React.FC<{ incognito?: boolean }> = ({ incognito = false }) => {
  const {
    settings,
    updateSettings,
    shortcuts,
    addShortcut,
    deleteShortcut,
    navigateCurrentTab,
    bookmarks,
    extensions,
    history,
  } = useBrowser();

  const [query, setQuery] = useState('');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [addShortcutOpen, setAddShortcutOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [bgFailed, setBgFailed] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const resolved = resolveOmniboxInput(query, settings.searchEngine, settings.httpsOnly);
    navigateCurrentTab(resolved.url);
  };

  const handleAddShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    const resolved = resolveOmniboxInput(newUrl, settings.searchEngine, settings.httpsOnly);
    addShortcut({ title: newTitle.trim(), url: resolved.url });
    setNewTitle('');
    setNewUrl('');
    setAddShortcutOpen(false);
  };

  if (incognito) {
    return (
      <div className="min-h-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 border border-slate-800">
              <EyeOff className="h-6 w-6 text-slate-200" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                You&apos;ve gone Incognito
              </h1>
              <p className="text-sm text-slate-400">
                Pages you view in this tab won&apos;t stick around in your Nelite browsing history.
              </p>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="mt-8">
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 focus-within:border-blue-500">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search privately or enter a web address"
                aria-label="Private search"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </form>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-800 pt-6 text-sm">
            <div>
              <h2 className="font-semibold text-slate-200">Nelite won&apos;t save:</h2>
              <ul className="mt-2 space-y-1.5 text-slate-400 text-xs">
                <li>Your browsing history in local or Cloud SQL sync</li>
                <li>Cookies and temporary session data after closing the tab</li>
                <li>Form inputs entered during private browsing</li>
              </ul>
            </div>
            <div>
              <h2 className="font-semibold text-slate-200">Third-party cookies blocked:</h2>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                Nelite Shield and strict cookie isolation remain active while browsing privately.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeWallpaper = WALLPAPERS[settings.wallpaper];
  const hasPhotoBg = Boolean(activeWallpaper?.src && !bgFailed);
  const enabledExtensionsCount = extensions.filter((e) => e.enabled).length;

  return (
    <div className="relative min-h-full flex flex-col justify-between overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Optional Atmospheric Wallpaper */}
      {hasPhotoBg && (
        <>
          <img
            src={activeWallpaper.src}
            alt={activeWallpaper.label}
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-slate-950/75" />
        </>
      )}

      {/* Main Centered Hub */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl text-center">
          <div className="inline-flex items-center gap-3">
            <img src="/icon.svg" alt="Nelite logo" className="h-11 w-11 rounded-xl shadow-sm" />
            <h1
              className={`text-4xl sm:text-5xl font-bold tracking-tight ${
                hasPhotoBg ? 'text-white' : 'text-slate-900 dark:text-white'
              }`}
            >
              Nelite
            </h1>
          </div>
          <p
            className={`mt-2 text-sm ${
              hasPhotoBg ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Fast, offline-capable web workspace
          </p>

          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="mt-8">
            <div
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-sm transition-colors ${
                hasPhotoBg
                  ? 'border-white/25 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
              } focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20`}
            >
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${SEARCH_ENGINES[settings.searchEngine].name} or type a URL`}
                aria-label="Search the web"
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
              <select
                aria-label="Default search engine"
                value={settings.searchEngine}
                onChange={(e) =>
                  updateSettings({ searchEngine: e.target.value as SearchEngineId })
                }
                className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none shrink-0"
              >
                {Object.entries(SEARCH_ENGINES).map(([id, engine]) => (
                  <option key={id} value={id}>
                    {engine.name}
                  </option>
                ))}
              </select>
            </div>
          </form>

          {/* Shortcuts Grid */}
          <div className="mt-8 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {shortcuts.map((sc) => {
              const Icon =
                sc.url === 'nelite://settings'
                  ? Settings
                  : sc.url === 'nelite://extensions'
                  ? Puzzle
                  : sc.url === 'nelite://password-manager'
                  ? KeyRound
                  : sc.url === 'nelite://dino'
                  ? Gamepad2
                  : Globe;

              return (
                <div key={sc.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => navigateCurrentTab(sc.url, sc.title)}
                    className={`flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border p-3 transition-colors ${
                      hasPhotoBg
                        ? 'border-white/15 bg-slate-900/55 text-white hover:bg-slate-900/80 backdrop-blur-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/15 text-blue-400 font-semibold text-sm shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="w-full truncate text-xs font-medium">{sc.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteShortcut(sc.id)}
                    aria-label={`Remove shortcut ${sc.title}`}
                    className="absolute -right-1 -top-1 hidden group-hover:flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-white hover:bg-red-600 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setAddShortcutOpen(true)}
              className={`flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-3 transition-colors ${
                hasPhotoBg
                  ? 'border-white/30 bg-slate-900/35 text-slate-200 hover:bg-slate-900/60'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-500/15 shrink-0">
                <Plus className="h-4 w-4" />
              </div>
              <span className="w-full truncate text-xs font-medium">Add shortcut</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Summary & Customize Bar */}
      <div
        className={`relative z-10 flex flex-wrap items-center justify-between gap-4 border-t px-6 py-3 text-xs ${
          hasPhotoBg
            ? 'border-white/15 bg-slate-950/60 text-slate-200 backdrop-blur-sm'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
        }`}
      >
        <div className="flex flex-wrap items-center gap-4 tabular-nums">
          <button
            type="button"
            onClick={() => navigateCurrentTab('nelite://bookmarks', 'Bookmarks')}
            className="flex items-center gap-1.5 hover:underline"
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>{bookmarks.length} bookmarks</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => navigateCurrentTab('nelite://extensions', 'Extensions')}
            className="flex items-center gap-1.5 hover:underline"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>{enabledExtensionsCount} active extensions</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => navigateCurrentTab('nelite://history', 'History')}
            className="hover:underline"
          >
            {history.length} recent visits
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCustomizeOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border border-current/20 px-3 py-1.5 font-medium hover:bg-white/10 transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Customize Nelite</span>
        </button>
      </div>

      {/* Add Shortcut Modal */}
      {addShortcutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleAddShortcut}
            className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xl"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Add shortcut
            </h2>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300">Name</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. GitHub"
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300">URL</label>
                <input
                  type="text"
                  required
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://github.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddShortcutOpen(false)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customize Appearance Drawer */}
      {customizeOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-5 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Palette className="h-4 w-4 text-blue-600" />
                Customize Nelite
              </h2>
              <button
                type="button"
                onClick={() => setCustomizeOpen(false)}
                aria-label="Close customize drawer"
                className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-5 text-xs">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">Appearance</div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['light', 'dark', 'system'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateSettings({ theme: mode })}
                      className={`rounded-lg border py-2 capitalize font-medium ${
                        settings.theme === mode
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  New Tab Backdrop
                </div>
                <div className="mt-2 space-y-2">
                  {(['alpine', 'studio', 'solid'] as const).map((wp) => (
                    <button
                      key={wp}
                      type="button"
                      onClick={() => {
                        setBgFailed(false);
                        updateSettings({ wallpaper: wp });
                      }}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 font-medium ${
                        settings.wallpaper === wp
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{WALLPAPERS[wp].label}</span>
                      {settings.wallpaper === wp && <span className="text-[11px]">Active</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">Toolbar</div>
                <label className="mt-2 flex items-center justify-between cursor-pointer">
                  <span>Show bookmarks bar</span>
                  <input
                    type="checkbox"
                    checked={settings.showBookmarksBar}
                    onChange={(e) => updateSettings({ showBookmarksBar: e.target.checked })}
                  />
                </label>
                <label className="mt-2 flex items-center justify-between cursor-pointer">
                  <span>Show home button</span>
                  <input
                    type="checkbox"
                    checked={settings.showHomeButton}
                    onChange={(e) => updateSettings({ showHomeButton: e.target.checked })}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
