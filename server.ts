import dns from 'node:dns/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import {
  clearUserHistory,
  createBookmark,
  createDownloadRecord,
  createSavedPassword,
  getUserBrowserData,
  recordHistoryVisit,
  removeBookmark,
  removeDownloadRecord,
  removeHistoryEntry,
  removeSavedPassword,
  upsertUserSettings,
} from './src/db/browserStore.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { type AuthRequest, requireAuth } from './src/middleware/auth.ts';
import { isBlockedIpAddress, validatePublicHttpUrl } from './src/utils/urlSafety.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

async function assertSafeResolvedHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const records = await dns.lookup(host, { all: true });
  if (!records.length) {
    throw new Error('Could not resolve target host.');
  }
  for (const record of records) {
    if (isBlockedIpAddress(record.address)) {
      throw new Error('Target host resolved to a restricted network address.');
    }
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ');
}

function sanitizeExternalHtml(rawHtml: string, baseUrl: string): {
  title: string;
  description: string;
  sanitizedHtml: string;
  readerParagraphs: string[];
  links: Array<{ text: string; url: string }>;
} {
  const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim()) : baseUrl;

  const descMatch =
    rawHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    rawHtml.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const description = descMatch ? decodeHtmlEntities(descMatch[1].trim()) : '';

  // Strip scripts, iframes, objects, embeds, meta refresh, and inline event handlers
  let cleaned = rawHtml
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object\b[\s\S]*?<\/object>/gi, '')
    .replace(/<embed\b[^>]*>/gi, '')
    .replace(/<meta[^>]+http-equiv=["']refresh["'][^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|src|action)\s*=\s*(["'])\s*(javascript|vbscript|data):[^"']*\2/gi, ' $1="#"');

  // Inject <base> so relative CSS & images resolve cleanly
  const safeBase = baseUrl.replace(/"/g, '&quot;');
  if (/<head[^>]*>/i.test(cleaned)) {
    cleaned = cleaned.replace(/<head[^>]*>/i, (m) => `${m}<base href="${safeBase}" target="_blank">`);
  } else {
    cleaned = `<head><base href="${safeBase}" target="_blank"></head>${cleaned}`;
  }

  // Extract links safely
  const links: Array<{ text: string; url: string }> = [];
  const seenLinkUrls = new Set<string>();
  const linkRegex = /<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(cleaned)) !== null && links.length < 40) {
    const rawHref = decodeHtmlEntities(match[1].trim());
    const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    if (!text || text.length < 2) continue;
    try {
      const resolved = new URL(rawHref, baseUrl);
      if ((resolved.protocol === 'http:' || resolved.protocol === 'https:') && !seenLinkUrls.has(resolved.toString())) {
        seenLinkUrls.add(resolved.toString());
        links.push({ text: text.slice(0, 90), url: resolved.toString() });
      }
    } catch {
      // Ignore invalid relative URLs
    }
  }

  // Extract readable paragraphs for Reader Mode
  const bodyMatch = cleaned.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const bodyChunk = (bodyMatch ? bodyMatch[1] : cleaned)
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, '');

  const readerParagraphs: string[] = [];
  const blockRegex = /<(p|h1|h2|h3|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = blockRegex.exec(bodyChunk)) !== null && readerParagraphs.length < 60) {
    const text = decodeHtmlEntities(blockMatch[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    if (text.length >= 20) {
      readerParagraphs.push(text);
    }
  }

  return { title, description, sanitizedHtml: cleaned, readerParagraphs, links };
}

async function fetchSafeExternalPage(rawUrl: string) {
  let currentUrl = rawUrl;
  const startedAt = Date.now();

  for (let hop = 0; hop < 4; hop++) {
    const check = validatePublicHttpUrl(currentUrl);
    if (!check.ok) {
      throw new Error(check.error);
    }
    await assertSafeResolvedHost(check.url);

    const response = await fetch(check.url.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'NeliteBrowser/132.0 (Web Compatibility Engine)',
        Accept: 'text/html,application/xhtml+xml,application/json,text/plain;q=0.9,*/*;q=0.8',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Redirect missing Location header.');
      }
      currentUrl = new URL(location, check.url).toString();
      continue;
    }

    const contentType = response.headers.get('content-type') || 'text/html';
    const rawBuffer = Buffer.from(await response.arrayBuffer());
    const capped = rawBuffer.subarray(0, 2 * 1024 * 1024).toString('utf8');
    const loadTimeMs = Date.now() - startedAt;

    const headerSummary: Record<string, string> = {};
    for (const key of ['content-type', 'cache-control', 'server', 'content-security-policy']) {
      const val = response.headers.get(key);
      if (val) headerSummary[key] = val;
    }

    if (contentType.includes('application/json') || contentType.includes('text/plain')) {
      const escaped = capped.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return {
        url: rawUrl,
        finalUrl: check.url.toString(),
        status: response.status,
        statusText: response.statusText,
        contentType,
        loadTimeMs,
        title: check.url.hostname,
        description: `${contentType} payload`,
        headers: headerSummary,
        html: `<html><body style="font-family:monospace;padding:24px;background:#0f172a;color:#e2e8f0;white-space:pre-wrap;line-height:1.6;">${escaped}</body></html>`,
        readerParagraphs: [capped.slice(0, 4000)],
        links: [],
      };
    }

    const parsed = sanitizeExternalHtml(capped, check.url.toString());
    return {
      url: rawUrl,
      finalUrl: check.url.toString(),
      status: response.status,
      statusText: response.statusText,
      contentType,
      loadTimeMs,
      title: parsed.title,
      description: parsed.description,
      headers: headerSummary,
      html: parsed.sanitizedHtml,
      readerParagraphs: parsed.readerParagraphs,
      links: parsed.links,
    };
  }

  throw new Error('Too many redirects.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', browser: 'Nelite', version: '132.0.6834.83' });
  });

  // Safe web proxy endpoint
  app.get('/api/browse', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const check = validatePublicHttpUrl(rawUrl);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }

    try {
      const result = await fetchSafeExternalPage(check.url.toString());
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to reach page.';
      res.status(502).json({ error: message });
    }
  });

  // Real live search endpoint (Wikipedia + DuckDuckGo Instant Answer)
  app.get('/api/search', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query) {
      return res.status(400).json({ error: 'Search query is required.' });
    }

    const results: Array<{ title: string; url: string; snippet: string; source: string }> = [];

    try {
      const [wikiRes, ddgRes] = await Promise.allSettled([
        fetch(
          `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=6&namespace=0&format=json`,
          { signal: AbortSignal.timeout(6000) }
        ).then((r) => r.json()),
        fetch(
          `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`,
          { signal: AbortSignal.timeout(6000) }
        ).then((r) => r.json()),
      ]);

      if (ddgRes.status === 'fulfilled' && ddgRes.value) {
        const ddg = ddgRes.value as {
          Heading?: string;
          AbstractText?: string;
          AbstractURL?: string;
          RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
        };
        if (ddg.AbstractText && ddg.AbstractURL) {
          results.push({
            title: ddg.Heading || query,
            url: ddg.AbstractURL,
            snippet: ddg.AbstractText,
            source: 'Instant Answer',
          });
        }
        if (Array.isArray(ddg.RelatedTopics)) {
          for (const topic of ddg.RelatedTopics.slice(0, 5)) {
            if (topic.FirstURL && topic.Text) {
              results.push({
                title: topic.Text.split(' - ')[0].slice(0, 80),
                url: topic.FirstURL,
                snippet: topic.Text,
                source: 'Web Index',
              });
            }
          }
        }
      }

      if (wikiRes.status === 'fulfilled' && Array.isArray(wikiRes.value)) {
        const titles = (wikiRes.value[1] as string[]) || [];
        const snippets = (wikiRes.value[2] as string[]) || [];
        const urls = (wikiRes.value[3] as string[]) || [];
        for (let i = 0; i < titles.length; i++) {
          if (urls[i] && !results.some((r) => r.url === urls[i])) {
            results.push({
              title: titles[i],
              url: urls[i],
              snippet: snippets[i] || `Encyclopedia entry for ${titles[i]}.`,
              source: 'Wikipedia',
            });
          }
        }
      }
    } catch (error) {
      console.error('Search aggregation error:', error);
    }

    res.json({ query, results });
  });

  // Authenticated Cloud SQL sync endpoints
  app.get('/api/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@nelite.user`;
      const name = typeof req.user!.name === 'string' ? req.user!.name : '';
      const picture = typeof req.user!.picture === 'string' ? req.user!.picture : '';

      const user = await getOrCreateUser(uid, email, name, picture);
      const data = await getUserBrowserData(user.id);
      res.json({ user, ...data });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to sync browser profile.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/settings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      const body = req.body || {};
      const updated = await upsertUserSettings(user.id, {
        theme: typeof body.theme === 'string' ? body.theme : undefined,
        accentColor: typeof body.accentColor === 'string' ? body.accentColor : undefined,
        searchEngine: typeof body.searchEngine === 'string' ? body.searchEngine : undefined,
        wallpaper: typeof body.wallpaper === 'string' ? body.wallpaper : undefined,
        showBookmarksBar: typeof body.showBookmarksBar === 'boolean' ? body.showBookmarksBar : undefined,
        showHomeButton: typeof body.showHomeButton === 'boolean' ? body.showHomeButton : undefined,
        startupBehavior: typeof body.startupBehavior === 'string' ? body.startupBehavior : undefined,
        safeBrowsing: typeof body.safeBrowsing === 'string' ? body.safeBrowsing : undefined,
        httpsOnly: typeof body.httpsOnly === 'boolean' ? body.httpsOnly : undefined,
        blockThirdPartyCookies:
          typeof body.blockThirdPartyCookies === 'boolean' ? body.blockThirdPartyCookies : undefined,
        doNotTrack: typeof body.doNotTrack === 'boolean' ? body.doNotTrack : undefined,
        defaultZoom: typeof body.defaultZoom === 'number' ? body.defaultZoom : undefined,
        fontSize: typeof body.fontSize === 'string' ? body.fontSize : undefined,
        flagsJson: typeof body.flagsJson === 'string' ? body.flagsJson : undefined,
        extensionsJson: typeof body.extensionsJson === 'string' ? body.extensionsJson : undefined,
        shortcutsJson: typeof body.shortcutsJson === 'string' ? body.shortcutsJson : undefined,
      });
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update settings.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/bookmarks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { title, url, folder, favicon } = req.body || {};
      if (typeof title !== 'string' || typeof url !== 'string' || !title.trim() || !url.trim()) {
        return res.status(400).json({ error: 'Bookmark title and url are required.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      const row = await createBookmark(user.id, {
        title: title.trim().slice(0, 200),
        url: url.trim().slice(0, 2048),
        folder: typeof folder === 'string' ? folder.trim().slice(0, 80) : 'Bookmarks Bar',
        favicon: typeof favicon === 'string' ? favicon.slice(0, 32) : '',
      });
      res.status(201).json(row);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create bookmark.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/bookmarks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid bookmark ID.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      await removeBookmark(user.id, id);
      res.json({ deleted: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to remove bookmark.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { title, url, favicon } = req.body || {};
      if (typeof title !== 'string' || typeof url !== 'string' || !url.trim()) {
        return res.status(400).json({ error: 'History url and title are required.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      const row = await recordHistoryVisit(user.id, {
        title: title.trim().slice(0, 200) || url,
        url: url.trim().slice(0, 2048),
        favicon: typeof favicon === 'string' ? favicon.slice(0, 32) : '',
      });
      res.status(201).json(row);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save history.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/history/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid history ID.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      await removeHistoryEntry(user.id, id);
      res.json({ deleted: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to remove history entry.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      await clearUserHistory(user.id);
      res.json({ cleared: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to clear history.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/passwords', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { siteUrl, username, passwordValue, notes } = req.body || {};
      if (
        typeof siteUrl !== 'string' ||
        typeof username !== 'string' ||
        typeof passwordValue !== 'string' ||
        !siteUrl.trim() ||
        !username.trim() ||
        !passwordValue
      ) {
        return res.status(400).json({ error: 'siteUrl, username, and passwordValue are required.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      const row = await createSavedPassword(user.id, {
        siteUrl: siteUrl.trim().slice(0, 500),
        username: username.trim().slice(0, 200),
        passwordValue: passwordValue.slice(0, 500),
        notes: typeof notes === 'string' ? notes.slice(0, 500) : '',
      });
      res.status(201).json(row);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save credential.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/passwords/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid password ID.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      await removeSavedPassword(user.id, id);
      res.json({ deleted: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete saved password.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/downloads', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { filename, url, mimeType, sizeBytes, status } = req.body || {};
      if (typeof filename !== 'string' || typeof url !== 'string' || !filename.trim()) {
        return res.status(400).json({ error: 'filename and url are required.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      const row = await createDownloadRecord(user.id, {
        filename: filename.trim().slice(0, 255),
        url: url.trim().slice(0, 2048),
        mimeType: typeof mimeType === 'string' ? mimeType.slice(0, 120) : 'application/octet-stream',
        sizeBytes: typeof sizeBytes === 'number' ? Math.max(0, Math.floor(sizeBytes)) : 0,
        status: typeof status === 'string' ? status.slice(0, 40) : 'completed',
      });
      res.status(201).json(row);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save download record.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/downloads/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid download ID.' });
      }
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || '');
      await removeDownloadRecord(user.id, id);
      res.json({ deleted: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete download record.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (
            filePath.endsWith('sw.js') ||
            path.basename(filePath).startsWith('workbox-') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          }
          if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nelite Browser server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
