import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  FileDown,
  FlaskConical,
  FolderPlus,
  Globe,
  HardDrive,
  HelpCircle,
  Home,
  Info,
  KeyRound,
  Layers,
  Lock,
  MoreVertical,
  PanelRight,
  Pin,
  Plus,
  Printer,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  UserCircle2,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useBrowser } from '../context/BrowserContext';
import {
  NELITE_VERSION,
  SEARCH_ENGINES,
  canGoBack,
  canGoForward,
  formatBytes,
  getOmniboxSuggestions,
  resolveOmniboxInput,
  type SearchEngineId,
} from '../utils/browserLogic';
import { downloadOfflineWebApp, downloadPageSnapshot } from '../lib/pwa';
import { PWAInstallButton } from './PWAInstallButton';

export const BrowserChrome: React.FC = () => {
  const {
    user,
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
    goBack,
    goForward,
    reloadTab,
    settings,
    updateSettings,
    bookmarks,
    addBookmark,
    deleteBookmark,
    isUrlBookmarked,
    history,
    extensions,
    toggleExtension,
    flags,
    devToolsOpen,
    setDevToolsOpen,
    sidePanelOpen,
    setSidePanelOpen,
    setClearDataOpen,
    findBarOpen,
    setFindBarOpen,
    findQuery,
    setFindQuery,
    downloads,
    addDownload,
  } = useBrowser();

  const [omniboxValue, setOmniboxValue] = useState(
    activeTab.url === 'nelite://newtab' ? '' : activeTab.url
  );
  const [omniboxFocused, setOmniboxFocused] = useState(false);
  const [selectedSuggestionIdx, setSelectedSuggestionIdx] = useState(-1);

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [extensionsOpen, setExtensionsOpen] = useState(false);
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [siteInfoOpen, setSiteInfoOpen] = useState(false);
  const [tabSearchOpen, setTabSearchOpen] = useState(false);
  const [tabSearchQuery, setTabSearchQuery] = useState('');
  const [tabContextId, setTabContextId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const omniboxRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!omniboxFocused) {
      setOmniboxValue(activeTab.url === 'nelite://newtab' ? '' : activeTab.url);
    }
  }, [activeTab.url, activeTabId, omniboxFocused]);

  // Global keyboard shortcuts (Ctrl+T, Ctrl+W, Ctrl+L, Ctrl+F, Ctrl+H, Ctrl+J, Ctrl+Shift+B)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        omniboxRef.current?.focus();
        omniboxRef.current?.select();
      } else if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFindBarOpen(true);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        updateSettings({ showBookmarksBar: !settings.showBookmarksBar });
      } else if (mod && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        navigateCurrentTab('nelite://history', 'History');
      } else if (mod && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        navigateCurrentTab('nelite://downloads', 'Downloads');
      } else if (e.key === 'F12' || (mod && e.shiftKey && e.key.toLowerCase() === 'i')) {
        e.preventDefault();
        setDevToolsOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setMenuOpen(false);
        setProfileOpen(false);
        setExtensionsOpen(false);
        setDownloadsOpen(false);
        setSiteInfoOpen(false);
        setTabSearchOpen(false);
        setTabContextId(null);
        setOmniboxFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    navigateCurrentTab,
    setDevToolsOpen,
    setFindBarOpen,
    settings.showBookmarksBar,
    updateSettings,
  ]);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-chrome-popover]')) {
        setMenuOpen(false);
        setProfileOpen(false);
        setExtensionsOpen(false);
        setDownloadsOpen(false);
        setSiteInfoOpen(false);
        setTabSearchOpen(false);
        setTabContextId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = omniboxFocused
    ? getOmniboxSuggestions(omniboxValue, bookmarks, history, settings.searchEngine)
    : [];

  const handleOmniboxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSuggestionIdx >= 0 && suggestions[selectedSuggestionIdx]) {
      const chosen = suggestions[selectedSuggestionIdx];
      navigateCurrentTab(chosen.url, chosen.label);
      setOmniboxFocused(false);
      setSelectedSuggestionIdx(-1);
      omniboxRef.current?.blur();
      return;
    }
    const resolved = resolveOmniboxInput(omniboxValue, settings.searchEngine, settings.httpsOnly);
    navigateCurrentTab(resolved.url);
    setOmniboxFocused(false);
    setSelectedSuggestionIdx(-1);
    omniboxRef.current?.blur();
  };

  const handleOmniboxKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedSuggestionIdx((idx) => Math.min(suggestions.length - 1, idx + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedSuggestionIdx((idx) => Math.max(-1, idx - 1));
    }
  };

  const isBookmarked = isUrlBookmarked(activeTab.url);
  const handleToggleBookmark = () => {
    if (activeTab.url === 'nelite://newtab') return;
    if (isBookmarked) {
      const match = bookmarks.find((b) => b.url === activeTab.url);
      if (match) deleteBookmark(match.id);
    } else {
      addBookmark({ title: activeTab.title, url: activeTab.url, folder: 'Bookmarks Bar' });
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(activeTab.url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSavePage = () => {
    const file = downloadPageSnapshot(activeTab.title, activeTab.url);
    addDownload({
      filename: file.filename,
      url: file.url,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
    });
    setMenuOpen(false);
    setDownloadsOpen(false);
  };

  const handleDownloadWebApp = () => {
    const file = downloadOfflineWebApp({
      version: NELITE_VERSION,
      bookmarkCount: bookmarks.length,
    });
    addDownload({
      filename: file.filename,
      url: file.url,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
    });
    setDownloadsOpen(false);
  };

  const readerFlagEnabled = flags.find((f) => f.id === 'enable-reader-mode')?.enabled ?? true;
  const isWebUrl = activeTab.url.startsWith('http://') || activeTab.url.startsWith('https://');
  const isInternal = activeTab.url.startsWith('nelite://');
  const isIncognito = activeTab.incognito;

  const groupColors: Record<string, string> = {
    blue: 'bg-blue-600 text-white',
    emerald: 'bg-emerald-600 text-white',
    amber: 'bg-amber-600 text-white',
    rose: 'bg-rose-600 text-white',
    violet: 'bg-violet-600 text-white',
    slate: 'bg-slate-600 text-white',
  };

  const visibleBookmarks = bookmarks.filter((b) => b.folder === 'Bookmarks Bar').slice(0, 10);

  return (
    <header
      className={`select-none border-b transition-colors ${
        isIncognito
          ? 'bg-slate-950 border-slate-800 text-slate-100'
          : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Row 1: Tab Strip */}
      <div className="flex items-center gap-1 px-2 pt-1.5 pb-0.5">
        {/* Tab Search Button */}
        <div className="relative" data-chrome-popover>
          <button
            type="button"
            onClick={() => setTabSearchOpen((o) => !o)}
            aria-label="Search open tabs"
            title="Search tabs"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronDown className="h-4 w-4" />
          </button>

          {tabSearchOpen && (
            <div className="absolute left-0 top-9 z-50 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-2 pb-2">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={tabSearchQuery}
                  onChange={(e) => setTabSearchQuery(e.target.value)}
                  placeholder="Search open or closed tabs..."
                  className="w-full bg-transparent text-xs outline-none text-slate-900 dark:text-slate-100"
                  autoFocus
                />
              </div>
              <div className="mt-1.5 max-h-64 overflow-y-auto space-y-0.5">
                {tabs
                  .filter(
                    (t) =>
                      t.title.toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
                      t.url.toLowerCase().includes(tabSearchQuery.toLowerCase())
                  )
                  .map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setActiveTabId(t.id);
                        setTabSearchOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                        t.id === activeTabId
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">{t.title}</span>
                      <span className="ml-2 text-[11px] text-slate-400 shrink-0">Open</span>
                    </button>
                  ))}
                {closedTabs.length > 0 && (
                  <div className="pt-1.5 mt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                      Recently Closed
                    </div>
                    {closedTabs.slice(0, 4).map((ct, i) => (
                      <button
                        key={`${ct.id}-${i}`}
                        type="button"
                        onClick={() => {
                          newTab(ct.url);
                          setTabSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <span className="truncate">{ct.title}</span>
                        <span className="ml-2 text-[11px] text-slate-400 shrink-0">Reopen</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Open Tabs Row */}
        <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
          {tabGroups.map((grp) => {
            const grpTabs = tabs.filter((t) => t.groupId === grp.id);
            if (grpTabs.length === 0) return null;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => toggleGroupCollapse(grp.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                  groupColors[grp.color] || 'bg-blue-600 text-white'
                }`}
              >
                {grp.title} ({grpTabs.length})
              </button>
            );
          })}

          {tabs.map((tab) => {
            const group = tab.groupId ? tabGroups.find((g) => g.id === tab.groupId) : null;
            if (group?.collapsed && tab.id !== activeTabId) return null;
            const isActive = tab.id === activeTabId;

            return (
              <div
                key={tab.id}
                className="relative flex items-center shrink-0"
                data-chrome-popover
              >
                <div
                  className={`group flex items-center gap-1.5 rounded-t-lg border-t border-x px-2.5 py-1.5 text-xs transition-colors ${
                    tab.pinned ? 'w-10 justify-center px-1.5' : 'min-w-[130px] max-w-[210px]'
                  } ${
                    isActive
                      ? isIncognito
                        ? 'bg-slate-900 border-slate-700 text-white font-medium'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-medium'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setTabContextId(tab.id);
                    }}
                    aria-label={`Switch to tab ${tab.title}`}
                    className="flex flex-1 items-center gap-1.5 min-w-0 text-left"
                  >
                    {tab.loading ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-600 shrink-0" />
                    ) : tab.incognito ? (
                      <EyeOff className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    ) : tab.url.startsWith('nelite://') ? (
                      <img src="/icon.svg" alt="" className="h-3.5 w-3.5 rounded-sm shrink-0" />
                    ) : (
                      <Globe className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    )}
                    {!tab.pinned && <span className="truncate">{tab.title}</span>}
                  </button>

                  {!tab.pinned && tab.muted && (
                    <button
                      type="button"
                      onClick={() => toggleMuteTab(tab.id)}
                      aria-label={`Unmute ${tab.title}`}
                      className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <VolumeX className="h-3 w-3" />
                    </button>
                  )}

                  {!tab.pinned && (
                    <button
                      type="button"
                      onClick={() => closeTab(tab.id)}
                      aria-label={`Close tab ${tab.title}`}
                      className="rounded p-0.5 text-slate-400 opacity-75 hover:opacity-100 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {tabContextId === tab.id && (
                  <div className="absolute left-0 top-9 z-50 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-xl text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        reloadTab();
                        setTabContextId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reload
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        duplicateTab(tab.id);
                        setTabContextId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Copy className="h-3.5 w-3.5" /> Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        togglePinTab(tab.id);
                        setTabContextId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pin className="h-3.5 w-3.5" /> {tab.pinned ? 'Unpin tab' : 'Pin tab'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleMuteTab(tab.id);
                        setTabContextId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {tab.muted ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                      {tab.muted ? 'Unmute site' : 'Mute site'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        createTabGroup(tab.id, 'Group', 'blue');
                        setTabContextId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <FolderPlus className="h-3.5 w-3.5" /> Add to new group
                    </button>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <button
                      type="button"
                      onClick={() => {
                        closeTab(tab.id);
                        setTabContextId(null);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <X className="h-3.5 w-3.5" /> Close tab
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => newTab('nelite://newtab')}
            aria-label="New Tab"
            title="New Tab (Ctrl+T)"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Right Strip: Incognito Indicator + PWA Install */}
        <div className="flex items-center gap-2 shrink-0 pr-1">
          {isIncognito && (
            <span className="flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium text-slate-300">
              <EyeOff className="h-3.5 w-3.5" />
              Incognito
            </span>
          )}
          <PWAInstallButton variant="toolbar" />
        </div>
      </div>

      {/* Row 2: Navigation & Omnibox Toolbar */}
      <div
        className={`flex items-center gap-1.5 px-2.5 py-1.5 ${
          isIncognito ? 'bg-slate-900' : 'bg-white dark:bg-slate-950'
        }`}
      >
        {/* Navigation Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={goBack}
            disabled={!canGoBack(activeTab)}
            aria-label="Back"
            title="Click to go back"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goForward}
            disabled={!canGoForward(activeTab)}
            aria-label="Forward"
            title="Click to go forward"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={reloadTab}
            aria-label="Reload page"
            title="Reload this page"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${activeTab.loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          {settings.showHomeButton && (
            <button
              type="button"
              onClick={() => navigateCurrentTab(settings.homepageUrl || 'nelite://newtab', 'New Tab')}
              aria-label="Home"
              title="Open home page"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Home className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Omnibox (Address & Search Bar) */}
        <div className="relative flex-1 min-w-0" data-chrome-popover>
          <form
            onSubmit={handleOmniboxSubmit}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 transition-colors ${
              omniboxFocused
                ? 'border-blue-500 ring-2 ring-blue-500/20 bg-white dark:bg-slate-900'
                : isIncognito
                ? 'border-slate-700 bg-slate-800/80 hover:bg-slate-800'
                : 'border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800/90'
            }`}
          >
            {/* Site Security / Info Lock Button */}
            <button
              type="button"
              onClick={() => setSiteInfoOpen((o) => !o)}
              aria-label="View site information"
              title="View site information and permissions"
              className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 shrink-0"
            >
              {isInternal ? (
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              ) : activeTab.url.startsWith('https://') ? (
                <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Info className="h-3.5 w-3.5 text-amber-500" />
              )}
            </button>

            <input
              ref={omniboxRef}
              type="text"
              aria-label="Address and search bar"
              value={omniboxValue}
              onChange={(e) => {
                setOmniboxValue(e.target.value);
                setSelectedSuggestionIdx(-1);
              }}
              onFocus={(e) => {
                setOmniboxFocused(true);
                e.currentTarget.select();
              }}
              onKeyDown={handleOmniboxKeyDown}
              placeholder={`Search ${SEARCH_ENGINES[settings.searchEngine].name} or type a URL (or nelite://settings)`}
              className="w-full bg-transparent text-sm outline-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />

            {/* Right-side Omnibox Actions */}
            <div className="flex items-center gap-1 shrink-0">
              {readerFlagEnabled && isWebUrl && (
                <button
                  type="button"
                  onClick={() => toggleReaderMode(activeTab.id)}
                  aria-label="Toggle Reader Mode"
                  title="Toggle Reader Mode"
                  className={`flex h-6 items-center gap-1 rounded px-1.5 text-xs transition-colors ${
                    activeTab.readerMode
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Reader</span>
                </button>
              )}

              {activeTab.zoom !== 100 && (
                <button
                  type="button"
                  onClick={() => setTabZoom(activeTab.id, 100, true)}
                  aria-label={`Reset zoom from ${activeTab.zoom}%`}
                  className="rounded px-1.5 py-0.5 text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                >
                  {activeTab.zoom}%
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyUrl}
                aria-label="Copy current URL"
                title="Copy URL"
                className="hidden sm:flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700"
              >
                {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>

              {activeTab.url !== 'nelite://newtab' && (
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this tab'}
                  title={isBookmarked ? 'Edit bookmark' : 'Bookmark this tab'}
                  className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      isBookmarked ? 'fill-amber-400 text-amber-500' : 'text-slate-500'
                    }`}
                  />
                </button>
              )}
            </div>
          </form>

          {/* Site Info Popover */}
          {siteInfoOpen && (
            <div className="absolute left-0 top-11 z-50 w-80 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xl text-xs">
              <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-slate-100">
                {isInternal ? (
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                ) : (
                  <Lock className="h-4 w-4 text-emerald-600" />
                )}
                <span>{isInternal ? 'Verified Nelite Internal Page' : 'Connection is Secure'}</span>
              </div>
              <p className="mt-1.5 text-slate-500 dark:text-slate-400">
                {isInternal
                  ? 'Built-in browser surface served directly by Nelite Core with offline support.'
                  : 'Requests are routed through Nelite SSRF-isolated transport with TLS validation.'}
              </p>
              <div className="mt-3 space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">HTTPS-First Mode</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {settings.httpsOnly ? 'Enabled' : 'Off'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Third-Party Cookies</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {settings.blockThirdPartyCookies ? 'Blocked' : 'Allowed'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Safe Browsing</span>
                  <span className="capitalize font-medium text-slate-900 dark:text-slate-100">
                    {settings.safeBrowsing}
                  </span>
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSiteInfoOpen(false);
                    navigateCurrentTab('nelite://settings', 'Settings');
                  }}
                  className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                >
                  Site settings
                </button>
              </div>
            </div>
          )}

          {/* Omnibox Autocomplete Dropdown */}
          {omniboxFocused && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-50 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-xl">
              {suggestions.map((sug, i) => (
                <button
                  key={sug.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigateCurrentTab(sug.url, sug.label);
                    setOmniboxFocused(false);
                    omniboxRef.current?.blur();
                  }}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left text-xs transition-colors ${
                    i === selectedSuggestionIdx
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-200'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {sug.kind === 'bookmark' ? (
                    <Star className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  ) : sug.kind === 'history' ? (
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  ) : sug.kind === 'internal' ? (
                    <Shield className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                  ) : (
                    <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {sug.label}
                  </span>
                  <span className="text-slate-400 truncate">— {sug.sublabel}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Action Icons: Downloads, Extensions, Side Panel, Profile, Three-dot Menu */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Top-right Quick Downloads Menu */}
          <div className="relative" data-chrome-popover>
            <button
              type="button"
              onClick={() => setDownloadsOpen((o) => !o)}
              aria-label="Downloads"
              title="Downloads & Save Web"
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                downloadsOpen
                  ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Download className="h-4 w-4" />
            </button>

            {downloadsOpen && (
              <div className="absolute right-0 top-10 z-50 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-xl text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                    Downloads
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDownloadsOpen(false);
                      navigateCurrentTab('nelite://downloads', 'Downloads');
                    }}
                    className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    Open all
                  </button>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadWebApp}
                    className="flex w-full items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-left font-medium text-white hover:bg-blue-700 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    <span>Download This Web (.html)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePage}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-left font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <FileDown className="h-3.5 w-3.5 shrink-0" />
                    <span>Save Current Page (.html)</span>
                  </button>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                    Recent Downloads
                  </div>
                  {downloads.length === 0 ? (
                    <div className="py-2 text-slate-500 dark:text-slate-400">
                      No downloads yet.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {downloads.slice(0, 4).map((dl) => (
                        <div
                          key={dl.id}
                          className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 bg-slate-50 dark:bg-slate-800/60"
                        >
                          <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                            {dl.filename}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 shrink-0">
                            {formatBytes(dl.sizeBytes)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Extensions Puzzle Menu */}
          <div className="relative hidden sm:block" data-chrome-popover>
            <button
              type="button"
              onClick={() => setExtensionsOpen((o) => !o)}
              aria-label="Extensions"
              title="Extensions"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Puzzle className="h-4 w-4" />
            </button>

            {extensionsOpen && (
              <div className="absolute right-0 top-10 z-50 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-xl text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                    Extensions
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setExtensionsOpen(false);
                      navigateCurrentTab('nelite://extensions', 'Extensions');
                    }}
                    className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    Manage
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {extensions.map((ext) => (
                    <div key={ext.id} className="flex items-center justify-between gap-2 py-1">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {ext.name}
                        </div>
                        <div className="text-[11px] text-slate-400">v{ext.version}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleExtension(ext.id)}
                        aria-label={`Toggle ${ext.name}`}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors shrink-0 ${
                          ext.enabled
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {ext.enabled ? 'On' : 'Off'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Side Panel Toggle */}
          <button
            type="button"
            onClick={() => setSidePanelOpen((o) => !o)}
            aria-label="Toggle side panel"
            title="Show side panel"
            className={`hidden sm:flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              sidePanelOpen
                ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <PanelRight className="h-4 w-4" />
          </button>

          {/* Profile / Firebase Auth Sync Popover */}
          <div className="relative" data-chrome-popover>
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              aria-label="Nelite Profile and Sync"
              title={user ? `Signed in as ${user.email}` : 'Sign in to sync'}
              className="flex h-8 items-center gap-1.5 rounded-lg px-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <UserCircle2 className="h-5 w-5 text-slate-600 dark:text-slate-300" />
              )}
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-10 z-50 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xl text-xs">
                {user ? (
                  <div>
                    <div className="flex items-center gap-3">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.displayName || 'Profile'}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <UserCircle2 className="h-10 w-10 text-slate-500" />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {user.displayName || 'Nelite User'}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 truncate">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-slate-600 dark:text-slate-300">
                      Sync status:{' '}
                      <span className="font-semibold capitalize text-slate-900 dark:text-white">
                        {syncStatus}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigateCurrentTab('nelite://password-manager', 'Password Manager');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <KeyRound className="h-3.5 w-3.5" /> Passwords & Autofill
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigateCurrentTab('nelite://settings', 'Settings');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Settings className="h-3.5 w-3.5" /> Sync & Profile Settings
                      </button>
                      <button
                        type="button"
                        onClick={signOutUser}
                        className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      Sign in to Nelite
                    </div>
                    <p className="mt-1 text-slate-500 dark:text-slate-400 leading-relaxed">
                      Sync your bookmarks, history, passwords, and browser settings across sessions.
                    </p>
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      className="mt-3 w-full rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                    >
                      Sign in with Google
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Three-Dot Chrome Menu (All Chrome Options) */}
          <div className="relative" ref={menuContainerRef} data-chrome-popover>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Customize and control Nelite"
              title="Customize and control Nelite"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-10 z-50 w-72 max-h-[82vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-2xl text-xs">
                <button
                  type="button"
                  onClick={() => {
                    newTab('nelite://newtab');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Plus className="h-4 w-4 text-slate-500" /> New tab
                  </span>
                  <span className="text-slate-400">Ctrl+T</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    newTab('nelite://newtab', { incognito: true });
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <EyeOff className="h-4 w-4 text-slate-500" /> New Incognito tab
                  </span>
                  <span className="text-slate-400">Ctrl+Shift+N</span>
                </button>
                {closedTabs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      reopenClosedTab();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <span className="flex items-center gap-2.5">
                      <RotateCcw className="h-4 w-4 text-slate-500" /> Reopen closed tab
                    </span>
                    <span className="text-slate-400">Ctrl+Shift+T</span>
                  </button>
                )}

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://history', 'History');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-slate-500" /> History
                  </span>
                  <span className="text-slate-400">Ctrl+H</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://downloads', 'Downloads');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Download className="h-4 w-4 text-slate-500" /> Downloads
                  </span>
                  <span className="text-slate-400">Ctrl+J</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://bookmarks', 'Bookmarks');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Bookmark className="h-4 w-4 text-slate-500" /> Bookmarks manager
                  </span>
                  <span className="text-slate-400">Ctrl+Shift+O</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ showBookmarksBar: !settings.showBookmarksBar });
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Layers className="h-4 w-4 text-slate-500" />
                    {settings.showBookmarksBar ? 'Hide bookmarks bar' : 'Show bookmarks bar'}
                  </span>
                  <span className="text-slate-400">Ctrl+Shift+B</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://extensions', 'Extensions');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Puzzle className="h-4 w-4 text-slate-500" /> Extensions
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://password-manager', 'Password Manager');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <KeyRound className="h-4 w-4 text-slate-500" /> Passwords and autofill
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  type="button"
                  onClick={() => {
                    setClearDataOpen(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-4 w-4 text-slate-500" /> Delete browsing data...
                </button>

                {/* Zoom Row */}
                <div className="flex items-center justify-between px-3.5 py-1.5">
                  <span className="text-slate-700 dark:text-slate-300">Zoom</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setTabZoom(activeTab.id, -10)}
                      aria-label="Zoom out"
                      className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-11 text-center font-mono tabular-nums">{activeTab.zoom}%</span>
                    <button
                      type="button"
                      onClick={() => setTabZoom(activeTab.id, 10)}
                      aria-label="Zoom in"
                      className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFindBarOpen(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Search className="h-4 w-4 text-slate-500" /> Find in page...
                  </span>
                  <span className="text-slate-400">Ctrl+F</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePage}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FileDown className="h-4 w-4 text-slate-500" /> Save page as...
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    window.print();
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Printer className="h-4 w-4 text-slate-500" /> Print...
                  </span>
                  <span className="text-slate-400">Ctrl+P</span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  type="button"
                  onClick={() => {
                    setDevToolsOpen((o) => !o);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Code2 className="h-4 w-4 text-slate-500" /> Developer tools
                  </span>
                  <span className="text-slate-400">F12</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://tasks', 'Task Manager');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <HardDrive className="h-4 w-4 text-slate-500" /> Task manager
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://flags', 'Experiments');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FlaskConical className="h-4 w-4 text-slate-500" /> Experiments (Flags)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://dino', 'Dino Runner');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-4 w-4 text-slate-500" /> Offline Dino Runner
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://settings', 'Settings');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4 text-slate-500" /> Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateCurrentTab('nelite://version', 'About Nelite');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <HelpCircle className="h-4 w-4 text-slate-500" /> About Nelite
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    v{NELITE_VERSION.split('.')[0]}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Bookmarks Bar */}
      {settings.showBookmarksBar && (
        <nav
          aria-label="Bookmarks bar"
          className={`hidden sm:flex items-center gap-1 border-t px-3 py-1 text-xs overflow-x-auto no-scrollbar ${
            isIncognito
              ? 'bg-slate-900 border-slate-800 text-slate-300'
              : 'bg-white dark:bg-slate-950 border-slate-100 dark:border-slate-900 text-slate-600 dark:text-slate-300'
          }`}
        >
          <button
            type="button"
            onClick={() => navigateCurrentTab('nelite://apps', 'Web Apps')}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="h-3.5 w-3.5 text-blue-600" />
            <span>Apps</span>
          </button>
          <span className="h-3.5 w-px bg-slate-200 dark:bg-slate-800 mx-1 shrink-0" />
          {visibleBookmarks.map((bm) => (
            <button
              key={bm.id}
              type="button"
              onClick={() => navigateCurrentTab(bm.url, bm.title)}
              title={bm.url}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 max-w-[160px]"
            >
              <Globe className="h-3 w-3 text-slate-400 shrink-0" />
              <span className="truncate">{bm.title}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigateCurrentTab('nelite://chrome-urls', 'Nelite URLs')}
            className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <span>All nelite:// URLs</span>
          </button>
        </nav>
      )}

      {/* Row 4: Find in Page Bar */}
      {findBarOpen && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-1.5 text-xs">
          <div className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Find in page..."
              aria-label="Find in page"
              autoFocus
              className="w-64 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs outline-none focus:border-blue-500"
            />
            {findQuery && (
              <span className="text-slate-500 dark:text-slate-400">
                Highlighting matches for &ldquo;{findQuery}&rdquo;
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setFindBarOpen(false);
              setFindQuery('');
            }}
            aria-label="Close find bar"
            className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </header>
  );
};
