import React, { useState } from 'react';
import { Code2, Database, Globe, Terminal, Trash2, X } from 'lucide-react';
import { useBrowser } from '../context/BrowserContext';

export const DevToolsDrawer: React.FC = () => {
  const {
    devToolsOpen,
    setDevToolsOpen,
    devToolsTab,
    setDevToolsTab,
    activeTab,
    consoleLogs,
    addConsoleLog,
    clearConsoleLogs,
    networkLogs,
    clearNetworkLogs,
    bookmarks,
    history,
    syncStatus,
  } = useBrowser();

  const [cmdInput, setCmdInput] = useState('');
  const [swState, setSwState] = useState<string>('Checking...');

  React.useEffect(() => {
    if (!devToolsOpen || devToolsTab !== 'application') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          setSwState(
            regs.length > 0 ? `Active (${regs.length} worker registered)` : 'Ready / Dev mode'
          );
        })
        .catch(() => setSwState('Unavailable'));
    } else {
      setSwState('Not supported');
    }
  }, [devToolsOpen, devToolsTab]);

  if (!devToolsOpen) return null;

  const handleConsoleRun = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = cmdInput.trim();
    if (!cmd) return;
    addConsoleLog('info', `> ${cmd}`);
    if (cmd === 'help') {
      addConsoleLog(
        'info',
        'Commands: nelite.url, nelite.title, nelite.zoom, nelite.bookmarks, nelite.sync, clear'
      );
    } else if (cmd === 'clear') {
      clearConsoleLogs();
    } else if (cmd === 'nelite.url') {
      addConsoleLog('info', activeTab.url);
    } else if (cmd === 'nelite.title') {
      addConsoleLog('info', activeTab.title);
    } else if (cmd === 'nelite.zoom') {
      addConsoleLog('info', `${activeTab.zoom}%`);
    } else if (cmd === 'nelite.bookmarks') {
      addConsoleLog('info', `${bookmarks.length} bookmarks stored`);
    } else if (cmd === 'nelite.sync') {
      addConsoleLog('info', `Cloud SQL sync status: ${syncStatus}`);
    } else {
      addConsoleLog('info', `Evaluated: "${cmd}" (type "help" for inspector helpers)`);
    }
    setCmdInput('');
  };

  return (
    <section
      aria-label="Nelite Developer Tools"
      className="h-64 shrink-0 border-t border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-200 flex flex-col text-xs font-mono"
    >
      {/* DevTools Tab Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5">
        <div className="flex items-center gap-1">
          {[
            { id: 'elements', label: 'Elements', icon: Code2 },
            { id: 'console', label: 'Console', icon: Terminal },
            { id: 'network', label: 'Network', icon: Globe },
            { id: 'application', label: 'Application', icon: Database },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setDevToolsTab(tab.id as 'elements' | 'console' | 'network' | 'application')
                }
                className={`flex items-center gap-1.5 rounded px-2.5 py-1 transition-colors ${
                  devToolsTab === tab.id
                    ? 'bg-slate-800 text-blue-400 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setDevToolsOpen(false)}
          aria-label="Close DevTools"
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* DevTools Panel Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {devToolsTab === 'elements' && (
          <div className="space-y-1.5 leading-relaxed text-slate-300">
            <div className="text-slate-500">&lt;!doctype html&gt;</div>
            <div>&lt;html lang=&quot;en&quot;&gt;</div>
            <div className="pl-4">&lt;head&gt;</div>
            <div className="pl-8 text-sky-300">&lt;title&gt;{activeTab.title}&lt;/title&gt;</div>
            <div className="pl-8 text-emerald-300">
              &lt;link rel=&quot;manifest&quot; href=&quot;/manifest.webmanifest&quot; /&gt;
            </div>
            <div className="pl-4">&lt;/head&gt;</div>
            <div className="pl-4">&lt;body data-url=&quot;{activeTab.url}&quot; data-zoom=&quot;{activeTab.zoom}%&quot;&gt;</div>
            <div className="pl-8 text-amber-300">
              &lt;nelite-viewport mode=&quot;{activeTab.readerMode ? 'reader' : 'standard'}&quot; incognito=&quot;{String(activeTab.incognito)}&quot; /&gt;
            </div>
            <div className="pl-4">&lt;/body&gt;</div>
            <div>&lt;/html&gt;</div>
          </div>
        )}

        {devToolsTab === 'console' && (
          <div className="flex h-full flex-col justify-between gap-2">
            <div className="space-y-1 overflow-y-auto">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={clearConsoleLogs}
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              </div>
              {consoleLogs.map((log) => (
                <div
                  key={log.id}
                  className={`border-b border-slate-900 py-1 ${
                    log.level === 'error'
                      ? 'text-red-400'
                      : log.level === 'warn'
                      ? 'text-amber-300'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="mr-2 text-slate-500">[{log.timestamp}]</span>
                  <span>{log.message}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleConsoleRun} className="flex items-center gap-2 border-t border-slate-800 pt-2">
              <span className="text-blue-400">&gt;</span>
              <input
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder="Type 'help', 'nelite.url', or 'clear'..."
                className="w-full bg-transparent text-xs text-slate-100 outline-none"
              />
            </form>
          </div>
        )}

        {devToolsTab === 'network' && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-slate-400">{networkLogs.length} requests captured</span>
              <button
                type="button"
                onClick={clearNetworkLogs}
                className="text-slate-400 hover:text-white"
              >
                Clear
              </button>
            </div>
            <table className="w-full text-left tabular-nums">
              <thead className="border-b border-slate-800 text-slate-500">
                <tr>
                  <th className="py-1 pr-3">Name</th>
                  <th className="py-1 pr-3">Method</th>
                  <th className="py-1 pr-3">Status</th>
                  <th className="py-1 pr-3">Type</th>
                  <th className="py-1 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {networkLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500">
                      Navigate to a web URL or run a search to inspect network timing.
                    </td>
                  </tr>
                ) : (
                  networkLogs.map((req) => (
                    <tr key={req.id}>
                      <td className="py-1.5 pr-3 max-w-[320px] truncate text-sky-300">{req.url}</td>
                      <td className="py-1.5 pr-3">{req.method}</td>
                      <td className="py-1.5 pr-3 text-emerald-400">{req.status}</td>
                      <td className="py-1.5 pr-3 text-slate-400">{req.type}</td>
                      <td className="py-1.5 text-right">{req.durationMs} ms</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {devToolsTab === 'application' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-1.5">
              <div className="font-semibold text-blue-400">PWA &amp; Service Worker</div>
              <div>Service Worker: {swState}</div>
              <div>Manifest: /manifest.webmanifest</div>
              <div>Display Mode: standalone</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-1.5 tabular-nums">
              <div className="font-semibold text-blue-400">Local &amp; Cloud SQL Storage</div>
              <div>Bookmarks cached: {bookmarks.length}</div>
              <div>History records: {history.length}</div>
              <div>Cloud SQL Sync: {syncStatus}</div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
