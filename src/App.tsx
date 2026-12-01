import React from 'react';
import { BrowserChrome } from './components/BrowserChrome';
import { ClearBrowsingDataModal, ErrorBoundary, SidePanel } from './components/BrowserModals';
import { DevToolsDrawer } from './components/DevToolsDrawer';
import { DinoGame } from './components/DinoGame';
import { InternalPages } from './components/InternalPages';
import { NewTabPage } from './components/NewTabPage';
import { OfflineIndicator } from './components/PWAInstallButton';
import { WebViewport } from './components/WebViewport';
import { BrowserProvider, useBrowser } from './context/BrowserContext';

const BrowserWorkspace: React.FC = () => {
  const { activeTab, navigateCurrentTab } = useBrowser();
  const url = activeTab.url;

  const renderViewport = () => {
    if (url === 'nelite://newtab') {
      return <NewTabPage incognito={activeTab.incognito} />;
    }
    if (url.startsWith('nelite://dino')) {
      return <DinoGame />;
    }
    if (url.startsWith('nelite://search')) {
      return <WebViewport tab={activeTab} />;
    }
    if (url.startsWith('nelite://')) {
      return <InternalPages url={url} />;
    }
    return <WebViewport tab={activeTab} />;
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <BrowserChrome />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <main className="flex-1 min-w-0 overflow-y-auto" style={{ zoom: url.startsWith('http') ? undefined : `${activeTab.zoom}%` }}>
          {renderViewport()}
        </main>
        <SidePanel />
      </div>
      <DevToolsDrawer />
      <ClearBrowsingDataModal />
      <OfflineIndicator onOpenDino={() => navigateCurrentTab('nelite://dino', 'Dino Runner')} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserProvider>
        <BrowserWorkspace />
      </BrowserProvider>
    </ErrorBoundary>
  );
}
