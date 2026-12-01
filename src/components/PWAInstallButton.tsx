import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileDown,
  HardDriveDownload,
  MonitorDown,
  WifiOff,
  X,
} from 'lucide-react';
import { useBrowser } from '../context/BrowserContext';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { downloadOfflineWebApp, downloadPageSnapshot } from '../lib/pwa';
import { NELITE_VERSION, formatBytes } from '../utils/browserLogic';

export const PWAInstallButton: React.FC<{ variant?: 'toolbar' | 'button' }> = ({
  variant = 'toolbar',
}) => {
  const { isInstallable, isInstalled, isIOS, install, offlineStatus, refreshOfflineStatus } =
    usePWAInstall();
  const { activeTab, bookmarks, addDownload, navigateCurrentTab } = useBrowser();
  const [modalOpen, setModalOpen] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    void refreshOfflineStatus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen, refreshOfflineStatus]);

  if (isInstalled) {
    return null;
  }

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
    setDownloadNotice(`Downloaded ${file.filename} (${formatBytes(file.sizeBytes)})`);
  };

  const handleSaveActivePage = () => {
    const file = downloadPageSnapshot(activeTab.title, activeTab.url);
    addDownload({
      filename: file.filename,
      url: file.url,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
    });
    setDownloadNotice(`Saved ${file.filename} (${formatBytes(file.sizeBytes)})`);
  };

  const handleNativeInstall = async () => {
    const accepted = await install();
    if (accepted) {
      setModalOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDownloadNotice(null);
          setModalOpen(true);
        }}
        title="Download or install Nelite Web Browser"
        aria-label="Download or install Nelite Web Browser"
        className={
          variant === 'toolbar'
            ? 'flex items-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0'
            : 'flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0'
        }
      >
        {isInstallable ? (
          <MonitorDown className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Download className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{variant === 'toolbar' ? (isInstallable ? 'Install' : 'Download') : 'Download & Install Nelite'}</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nelite-download-modal-title"
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl text-slate-900 dark:text-slate-100"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img src="/pwa-192x192.png" alt="Nelite" className="h-8 w-8 rounded-lg" />
                <div>
                  <h3
                    id="nelite-download-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Download &amp; Install Nelite
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Offline PWA powered by vite-plugin-pwa
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close download modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Service Worker</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {offlineStatus.swActive
                    ? 'Active (Offline Ready)'
                    : offlineStatus.swRegistered
                    ? 'Registered'
                    : 'Initializing'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Offline Caches</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {offlineStatus.cacheCount} cached store{offlineStatus.cacheCount === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {isInstallable && (
                <button
                  type="button"
                  onClick={handleNativeInstall}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                >
                  <MonitorDown className="h-4 w-4" />
                  <span>Install Nelite App (PWA)</span>
                </button>
              )}

              {!isInstallable && isIOS && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  To install on iPhone/iPad: tap <strong>Share</strong> in Safari, then choose{' '}
                  <strong>Add to Home Screen</strong>.
                </div>
              )}

              {!isInstallable && !isIOS && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  To install as a desktop window, use your browser&apos;s address bar{' '}
                  <strong>Install</strong> icon, or download the standalone offline launcher below.
                </div>
              )}

              <button
                type="button"
                onClick={handleDownloadWebApp}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
              >
                <HardDriveDownload className="h-4 w-4" />
                <span>Download This Web (.html)</span>
              </button>

              <button
                type="button"
                onClick={handleSaveActivePage}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <FileDown className="h-4 w-4" />
                <span>Save Current Tab ({activeTab.title.slice(0, 24)})</span>
              </button>
            </div>

            {downloadNotice && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{downloadNotice}</span>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  navigateCurrentTab('nelite://downloads', 'Downloads');
                }}
                className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open Downloads Manager
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ onOpenDino?: () => void }> = ({ onOpenDino }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline Mode — Cached shell &amp; local data active</span>
      {onOpenDino && (
        <button
          type="button"
          onClick={onOpenDino}
          className="rounded bg-white/20 px-2 py-0.5 text-xs font-semibold hover:bg-white/30 transition-colors"
        >
          Play Dino
        </button>
      )}
    </div>
  );
};
