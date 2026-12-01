import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  FileDown,
  Globe,
  Link2,
  RefreshCw,
  Search,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import { useBrowser } from '../context/BrowserContext';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { SEARCH_ENGINES, type BrowserTab, type SearchEngineId } from '../utils/browserLogic';

interface BrowsePayload {
  url: string;
  finalUrl: string;
  status: number;
  statusText: string;
  contentType: string;
  loadTimeMs: number;
  title: string;
  description: string;
  headers: Record<string, string>;
  html: string;
  readerParagraphs: string[];
  links: Array<{ text: string; url: string }>;
}

interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export const WebViewport: React.FC<{ tab: BrowserTab }> = ({ tab }) => {
  const {
    navigateCurrentTab,
    updateTabMetadata,
    reloadTab,
    reloadNonce,
    settings,
    extensions,
    recordNetworkLog,
    addConsoleLog,
    addDownload,
    toggleReaderMode,
    findQuery,
  } = useBrowser();

  const isOnline = useOnlineStatus();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pageData, setPageData] = useState<BrowsePayload | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [linksDrawerOpen, setLinksDrawerOpen] = useState(false);

  const isSearchUrl = tab.url.startsWith('nelite://search');
  const darkReaderEnabled = extensions.find((e) => e.id === 'ext-dark')?.enabled ?? false;
  const shieldEnabled = extensions.find((e) => e.id === 'ext-shield')?.enabled ?? true;

  useEffect(() => {
    let cancelled = false;

    const loadContent = async () => {
      if (!isOnline) {
        setErrorMsg('No internet connection. Nelite is currently in offline mode.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      updateTabMetadata(tab.id, { loading: true });

      if (isSearchUrl) {
        const parsed = new URL(tab.url.replace('nelite://', 'https://nelite.local/'));
        const q = parsed.searchParams.get('q') || '';
        const started = Date.now();
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
          const durationMs = Date.now() - started;
          recordNetworkLog({
            method: 'GET',
            url: `/api/search?q=${q}`,
            status: res.status,
            durationMs,
            type: 'xhr',
          });
          if (!res.ok) throw new Error('Search request failed.');
          const data = await res.json();
          if (!cancelled) {
            setSearchResults(data.results || []);
            updateTabMetadata(tab.id, {
              title: `${q} — Nelite Search`,
              loading: false,
              loadTimeMs: durationMs,
              statusCode: res.status,
            });
          }
        } catch (err: unknown) {
          if (!cancelled) {
            setErrorMsg(err instanceof Error ? err.message : 'Unable to reach search index.');
            updateTabMetadata(tab.id, { loading: false });
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }

      // Live external URL via safe server proxy
      const started = Date.now();
      try {
        const res = await fetch(`/api/browse?url=${encodeURIComponent(tab.url)}`);
        const durationMs = Date.now() - started;
        recordNetworkLog({
          method: 'GET',
          url: tab.url,
          status: res.status,
          durationMs,
          type: 'document',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (!cancelled) {
          setPageData(data);
          updateTabMetadata(tab.id, {
            title: data.title || tab.title,
            loading: false,
            loadTimeMs: data.loadTimeMs ?? durationMs,
            statusCode: data.status,
          });
          addConsoleLog(
            'info',
            `Loaded ${data.finalUrl} (${data.status}) in ${data.loadTimeMs}ms${
              shieldEnabled ? ' · Nelite Shield active' : ''
            }`
          );
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to load web page.';
          setErrorMsg(msg);
          updateTabMetadata(tab.id, { loading: false });
          addConsoleLog('error', `Navigation error for ${tab.url}: ${msg}`);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadContent();
    return () => {
      cancelled = true;
    };
  }, [tab.url, reloadNonce, isOnline]);

  // Search Results Page
  if (isSearchUrl) {
    const parsed = new URL(tab.url.replace('nelite://', 'https://nelite.local/'));
    const q = parsed.searchParams.get('q') || '';
    const engineId = (parsed.searchParams.get('engine') as SearchEngineId) || settings.searchEngine;
    const engine = SEARCH_ENGINES[engineId] || SEARCH_ENGINES.duckduckgo;

    return (
      <div className="min-h-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-6 py-8">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Search className="h-3.5 w-3.5" />
                <span>Nelite Search</span>
                <span aria-hidden="true">·</span>
                <span>Preferred Engine: {engine.name}</span>
              </div>
              <h1 className="mt-1 text-xl font-semibold tracking-tight">
                Results for &ldquo;{q}&rdquo;
              </h1>
            </div>
            <a
              href={engine.externalSearchUrl(q)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <span>Open on {engine.name}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {loading ? (
            <div className="mt-6 space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 animate-pulse"
                />
              ))}
            </div>
          ) : errorMsg ? (
            <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center">
              <WifiOff className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-medium">{errorMsg}</p>
              <button
                type="button"
                onClick={() => navigateCurrentTab('nelite://dino', 'Dino Runner')}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Play Offline Dino Runner
              </button>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No instant index matches found for &ldquo;{q}&rdquo;.
              </p>
              <a
                href={engine.externalSearchUrl(q)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Search directly on {engine.name} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {searchResults.map((item, idx) => (
                <article
                  key={`${item.url}-${idx}`}
                  className="border-b border-slate-100 dark:border-slate-900 pb-5 last:border-b-0"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Globe className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.url}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{item.source}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateCurrentTab(item.url, item.title)}
                    className="mt-1 text-left text-base font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {item.title}
                  </button>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.snippet}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Error / Offline state for External Web URL
  if (errorMsg) {
    return (
      <div className="min-h-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-lg">
          <div className="flex items-center gap-3 text-slate-700 dark:text-slate-200">
            {isOnline ? <ShieldAlert className="h-8 w-8 text-amber-500" /> : <WifiOff className="h-8 w-8 text-slate-400" />}
            <div>
              <h1 className="text-xl font-semibold">
                {isOnline ? "This site can't be reached inside sandbox" : "You're offline"}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{tab.url}</p>
            </div>
          </div>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {errorMsg}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={reloadTab}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Try Again</span>
            </button>
            <a
              href={tab.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <span>Open in External Window</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => navigateCurrentTab('nelite://dino', 'Dino Runner')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Open Dino Runner
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveSnapshot = () => {
    if (!pageData) return;
    const filename = `${(pageData.title || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
    addDownload({
      filename,
      url: pageData.finalUrl,
      mimeType: 'text/html',
      sizeBytes: pageData.html.length,
    });
    const blob = new Blob([pageData.html], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const highlightText = (text: string) => {
    if (!findQuery.trim()) return text;
    const q = findQuery.trim();
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-amber-300 text-slate-900 rounded px-0.5">
          {text.slice(idx, idx + q.length)}
        </mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-950">
      {/* Slim Loading Bar */}
      {loading && <div className="h-0.5 w-full bg-blue-600 animate-pulse" />}

      {/* Compact Page Utility Strip */}
      {pageData && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-1.5 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 min-w-0 tabular-nums">
            <span className="font-medium text-slate-800 dark:text-slate-100 truncate max-w-[260px]">
              {pageData.title}
            </span>
            <span aria-hidden="true">·</span>
            <span>HTTP {pageData.status}</span>
            <span aria-hidden="true">·</span>
            <span>{pageData.loadTimeMs} ms</span>
            {shieldEnabled && (
              <>
                <span aria-hidden="true">·</span>
                <span>Scripts stripped by Nelite Shield</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleReaderMode(tab.id)}
              className={`flex items-center gap-1 rounded px-2 py-1 font-medium transition-colors ${
                tab.readerMode
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{tab.readerMode ? 'Exit Reader' : 'Reader View'}</span>
            </button>
            {pageData.links.length > 0 && (
              <button
                type="button"
                onClick={() => setLinksDrawerOpen((o) => !o)}
                className="flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Links ({pageData.links.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
            <a
              href={pageData.finalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>External</span>
            </a>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {loading && !pageData ? (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
            <RefreshCw className="mr-2 h-4 w-4 animate-spin text-blue-600" />
            Fetching {tab.url}...
          </div>
        ) : pageData && tab.readerMode ? (
          <div className="flex-1 overflow-y-auto px-6 py-10">
            <article
              className="mx-auto max-w-2xl space-y-5"
              style={{ zoom: `${tab.zoom}%` }}
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {pageData.finalUrl}
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {highlightText(pageData.title)}
              </h1>
              {pageData.description && (
                <p className="text-base text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 pb-4">
                  {highlightText(pageData.description)}
                </p>
              )}
              {pageData.readerParagraphs.length > 0 ? (
                pageData.readerParagraphs.map((para, i) => (
                  <p
                    key={i}
                    className="text-base leading-relaxed text-slate-800 dark:text-slate-200"
                  >
                    {highlightText(para)}
                  </p>
                ))
              ) : (
                <p className="text-sm text-slate-500">
                  No long-form article paragraphs detected. Switch out of Reader View to inspect the full rendered document.
                </p>
              )}
            </article>
          </div>
        ) : pageData ? (
          <iframe
            title={pageData.title}
            sandbox="allow-forms"
            srcDoc={pageData.html}
            className={`h-full w-full flex-1 border-0 bg-white ${
              darkReaderEnabled ? 'invert hue-rotate-180' : ''
            }`}
            style={{ zoom: `${tab.zoom}%` }}
          />
        ) : null}

        {/* Extracted Links Navigation Drawer */}
        {linksDrawerOpen && pageData && (
          <aside className="w-72 shrink-0 overflow-y-auto border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Navigate Page Links
            </div>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              Click any link to open it inside this Nelite tab.
            </p>
            <div className="mt-3 space-y-1.5">
              {pageData.links.map((lk, i) => (
                <button
                  key={`${lk.url}-${i}`}
                  type="button"
                  onClick={() => {
                    setLinksDrawerOpen(false);
                    navigateCurrentTab(lk.url, lk.text);
                  }}
                  className="block w-full rounded-lg border border-slate-100 dark:border-slate-800 px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="font-medium text-blue-700 dark:text-blue-400 truncate">
                    {lk.text}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{lk.url}</div>
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
