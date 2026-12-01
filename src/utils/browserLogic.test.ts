import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canGoBack,
  canGoForward,
  createBrowserTab,
  evaluatePasswordStrength,
  formatBytes,
  getOmniboxSuggestions,
  goBackTab,
  goForwardTab,
  navigateTab,
  resolveOmniboxInput,
  DEFAULT_BOOKMARKS,
} from './browserLogic';
import { isBlockedHostname, validatePublicHttpUrl } from './urlSafety';
import { buildOfflineWebAppHtml, sanitizeSlug } from './pwaArchive';

test('resolveOmniboxInput routes internal nelite:// and chrome:// aliases', () => {
  assert.deepEqual(resolveOmniboxInput('nelite://settings'), {
    url: 'nelite://settings',
    kind: 'internal',
  });
  assert.deepEqual(resolveOmniboxInput('chrome://flags'), {
    url: 'nelite://flags',
    kind: 'internal',
  });
  assert.deepEqual(resolveOmniboxInput('chrome://dino'), {
    url: 'nelite://dino',
    kind: 'internal',
  });
});

test('resolveOmniboxInput blocks dangerous script/data schemes', () => {
  const res = resolveOmniboxInput('javascript:alert(1)');
  assert.equal(res.blocked, true);
  assert.equal(res.url, 'nelite://newtab');

  const dataRes = resolveOmniboxInput('data:text/html,<script>alert(1)</script>');
  assert.equal(dataRes.blocked, true);
});

test('resolveOmniboxInput upgrades domain input to https and turns phrases into searches', () => {
  const domainRes = resolveOmniboxInput('example.com/docs', 'duckduckgo', true);
  assert.equal(domainRes.kind, 'web');
  assert.equal(domainRes.url, 'https://example.com/docs');

  const httpUpgrade = resolveOmniboxInput('http://example.com', 'duckduckgo', true);
  assert.equal(httpUpgrade.url, 'https://example.com/');

  const searchRes = resolveOmniboxInput('what is progressive web app', 'google', true);
  assert.equal(searchRes.kind, 'search');
  assert.equal(searchRes.query, 'what is progressive web app');
  assert.match(searchRes.url, /^nelite:\/\/search\?q=/);
});

test('tab history stack supports forward/back and truncates forward stack on new navigation', () => {
  let tab = createBrowserTab({ url: 'nelite://newtab', title: 'New Tab' });
  assert.equal(canGoBack(tab), false);
  assert.equal(canGoForward(tab), false);

  tab = navigateTab(tab, 'https://example.com', 'Example Domain');
  tab = navigateTab(tab, 'nelite://settings', 'Settings');
  assert.equal(canGoBack(tab), true);
  assert.equal(canGoForward(tab), false);

  tab = goBackTab(tab);
  assert.equal(tab.url, 'https://example.com');
  assert.equal(canGoForward(tab), true);

  tab = goForwardTab(tab);
  assert.equal(tab.url, 'nelite://settings');

  tab = goBackTab(tab);
  tab = navigateTab(tab, 'nelite://bookmarks', 'Bookmarks');
  assert.equal(canGoForward(tab), false);
  assert.equal(tab.historyStack.length, 3);
});

test('urlSafety blocks localhost, private IPv4/IPv6, metadata IPs, and non-HTTP schemes', () => {
  assert.equal(isBlockedHostname('localhost'), true);
  assert.equal(isBlockedHostname('127.0.0.1'), true);
  assert.equal(isBlockedHostname('169.254.169.254'), true);
  assert.equal(isBlockedHostname('10.0.0.5'), true);
  assert.equal(isBlockedHostname('192.168.1.10'), true);
  assert.equal(isBlockedHostname('172.16.0.1'), true);
  assert.equal(isBlockedHostname('[::1]'), true);
  assert.equal(isBlockedHostname('2130706433'), true);
  assert.equal(isBlockedHostname('en.wikipedia.org'), false);

  assert.equal(validatePublicHttpUrl('file:///etc/passwd').ok, false);
  assert.equal(validatePublicHttpUrl('http://user:pass@example.com').ok, false);
  assert.equal(validatePublicHttpUrl('http://127.0.0.1:3000').ok, false);
  assert.equal(validatePublicHttpUrl('https://example.com/hello').ok, true);
});

test('omnibox suggestions, byte formatting, and password strength', () => {
  const suggestions = getOmniboxSuggestions('wiki', DEFAULT_BOOKMARKS, [], 'duckduckgo');
  assert.ok(suggestions.some((s) => s.url.includes('wikipedia.org')));
  assert.equal(suggestions[0].kind, 'search');

  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(1048576), '1.0 MB');

  assert.equal(evaluatePasswordStrength('abc').label, 'Weak');
  assert.equal(evaluatePasswordStrength('HelloWorld1').label, 'Fair');
  assert.equal(evaluatePasswordStrength('Nelite#Browser2026!').label, 'Strong');
});

test('buildOfflineWebAppHtml escapes untrusted inputs and produces valid download metadata', () => {
  const pkg = buildOfflineWebAppHtml({
    appName: '<script>alert(1)</script>',
    originUrl: 'javascript:alert(1)',
    bookmarkCount: 4,
  });
  assert.equal(pkg.filename, 'nelite-web-browser.html');
  assert.equal(pkg.mimeType, 'text/html');
  assert.ok(pkg.sizeBytes > 500);
  assert.equal(pkg.html.includes('<script>alert(1)</script>'), false);
  assert.equal(pkg.html.includes('javascript:alert(1)'), false);
  assert.equal(pkg.html.includes('http://localhost:3000/'), true);
  assert.equal(sanitizeSlug('Nelite Web App 2026!'), 'nelite-web-app-2026');
});
