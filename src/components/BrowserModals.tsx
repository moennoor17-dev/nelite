import React, { useState } from 'react';
import { Bookmark, Clock, Globe, Trash2, X } from 'lucide-react';
import { useBrowser } from '../context/BrowserContext';

export const SidePanel: React.FC = () => {
  const {
    sidePanelOpen,
    setSidePanelOpen,
    sidePanelTab,
    setSidePanelTab,
    bookmarks,
    history,
    navigateCurrentTab,
  } = useBrowser();

  if (!sidePanelOpen) return null;

  return (
    <aside
      aria-label="Browser Side Panel"
      className="w-72 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col text-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSidePanelTab('bookmarks')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
              sidePanelTab === 'bookmarks'
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Bookmarks
          </button>
          <button
            type="button"
            onClick={() => setSidePanelTab('history')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
              sidePanelTab === 'history'
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> History
          </button>
        </div>
        <button
          type="button"
          onClick={() => setSidePanelOpen(false)}
          aria-label="Close side panel"
          className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {sidePanelTab === 'bookmarks'
          ? bookmarks.map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => navigateCurrentTab(bm.url, bm.title)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {bm.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{bm.url}</div>
                </div>
              </button>
            ))
          : history.slice(0, 40).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => navigateCurrentTab(h.url, h.title)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {h.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{h.url}</div>
                </div>
              </button>
            ))}
      </div>
    </aside>
  );
};

export const ClearBrowsingDataModal: React.FC = () => {
  const { clearDataOpen, setClearDataOpen, clearHistory, clearNetworkLogs, clearConsoleLogs } =
    useBrowser();
  const [clearHist, setClearHist] = useState(true);
  const [clearCache, setClearCache] = useState(true);

  if (!clearDataOpen) return null;

  const handleConfirm = () => {
    if (clearHist) clearHistory();
    if (clearCache) {
      clearNetworkLogs();
      clearConsoleLogs();
    }
    setClearDataOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
            <Trash2 className="h-4 w-4 text-red-600" />
            Delete browsing data
          </h2>
          <button
            type="button"
            onClick={() => setClearDataOpen(false)}
            aria-label="Close modal"
            className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs text-slate-700 dark:text-slate-300">
          <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
            <span>Browsing history</span>
            <input
              type="checkbox"
              checked={clearHist}
              onChange={(e) => setClearHist(e.target.checked)}
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
            <span>Cached DevTools network &amp; console logs</span>
            <input
              type="checkbox"
              checked={clearCache}
              onChange={(e) => setClearCache(e.target.checked)}
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setClearDataOpen(false)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            Delete data
          </button>
        </div>
      </div>
    </div>
  );
};

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6">
          <div className="max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h1 className="text-lg font-semibold">Nelite encountered a tab error</h1>
            <p className="mt-2 text-xs text-slate-500">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Reload Viewport
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
