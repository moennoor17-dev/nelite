import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bookmarks,
  browserSettings,
  downloads,
  historyEntries,
  savedPasswords,
} from './schema.ts';

export async function getUserBrowserData(userId: number) {
  try {
    const [userBookmarks, userHistory, userSettingsRows, userPasswords, userDownloads] =
      await Promise.all([
        db
          .select()
          .from(bookmarks)
          .where(eq(bookmarks.userId, userId))
          .orderBy(desc(bookmarks.createdAt)),
        db
          .select()
          .from(historyEntries)
          .where(eq(historyEntries.userId, userId))
          .orderBy(desc(historyEntries.visitedAt))
          .limit(200),
        db
          .select()
          .from(browserSettings)
          .where(eq(browserSettings.userId, userId))
          .limit(1),
        db
          .select()
          .from(savedPasswords)
          .where(eq(savedPasswords.userId, userId))
          .orderBy(desc(savedPasswords.updatedAt)),
        db
          .select()
          .from(downloads)
          .where(eq(downloads.userId, userId))
          .orderBy(desc(downloads.createdAt))
          .limit(100),
      ]);

    return {
      bookmarks: userBookmarks,
      history: userHistory,
      settings: userSettingsRows[0] ?? null,
      passwords: userPasswords,
      downloads: userDownloads,
    };
  } catch (error) {
    console.error('Database error in getUserBrowserData:', error);
    throw new Error('Failed to load browser sync data.', { cause: error });
  }
}

export async function upsertUserSettings(
  userId: number,
  data: Partial<{
    theme: string;
    accentColor: string;
    searchEngine: string;
    wallpaper: string;
    showBookmarksBar: boolean;
    showHomeButton: boolean;
    startupBehavior: string;
    safeBrowsing: string;
    httpsOnly: boolean;
    blockThirdPartyCookies: boolean;
    doNotTrack: boolean;
    defaultZoom: number;
    fontSize: string;
    flagsJson: string;
    extensionsJson: string;
    shortcutsJson: string;
  }>
) {
  try {
    const rows = await db
      .insert(browserSettings)
      .values({
        userId,
        ...data,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: browserSettings.userId,
        set: {
          ...data,
          updatedAt: new Date(),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in upsertUserSettings:', error);
    throw new Error('Failed to save browser settings.', { cause: error });
  }
}

export async function createBookmark(
  userId: number,
  data: { title: string; url: string; folder?: string; favicon?: string }
) {
  try {
    const existing = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.userId, userId), eq(bookmarks.url, data.url)))
      .limit(1);

    if (existing[0]) {
      const updated = await db
        .update(bookmarks)
        .set({
          title: data.title,
          folder: data.folder ?? existing[0].folder,
          favicon: data.favicon ?? existing[0].favicon,
        })
        .where(and(eq(bookmarks.id, existing[0].id), eq(bookmarks.userId, userId)))
        .returning();
      return updated[0];
    }

    const rows = await db
      .insert(bookmarks)
      .values({
        userId,
        title: data.title,
        url: data.url,
        folder: data.folder ?? 'Bookmarks Bar',
        favicon: data.favicon ?? '',
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in createBookmark:', error);
    throw new Error('Failed to save bookmark.', { cause: error });
  }
}

export async function removeBookmark(userId: number, bookmarkId: number) {
  try {
    await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.id, bookmarkId), eq(bookmarks.userId, userId)));
  } catch (error) {
    console.error('Database error in removeBookmark:', error);
    throw new Error('Failed to delete bookmark.', { cause: error });
  }
}

export async function recordHistoryVisit(
  userId: number,
  data: { title: string; url: string; favicon?: string }
) {
  try {
    const rows = await db
      .insert(historyEntries)
      .values({
        userId,
        title: data.title,
        url: data.url,
        favicon: data.favicon ?? '',
        visitCount: 1,
        visitedAt: new Date(),
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in recordHistoryVisit:', error);
    throw new Error('Failed to record browsing history.', { cause: error });
  }
}

export async function removeHistoryEntry(userId: number, entryId: number) {
  try {
    await db
      .delete(historyEntries)
      .where(and(eq(historyEntries.id, entryId), eq(historyEntries.userId, userId)));
  } catch (error) {
    console.error('Database error in removeHistoryEntry:', error);
    throw new Error('Failed to delete history entry.', { cause: error });
  }
}

export async function clearUserHistory(userId: number) {
  try {
    await db.delete(historyEntries).where(eq(historyEntries.userId, userId));
  } catch (error) {
    console.error('Database error in clearUserHistory:', error);
    throw new Error('Failed to clear browsing history.', { cause: error });
  }
}

export async function createSavedPassword(
  userId: number,
  data: { siteUrl: string; username: string; passwordValue: string; notes?: string }
) {
  try {
    const rows = await db
      .insert(savedPasswords)
      .values({
        userId,
        siteUrl: data.siteUrl,
        username: data.username,
        passwordValue: data.passwordValue,
        notes: data.notes ?? '',
        updatedAt: new Date(),
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in createSavedPassword:', error);
    throw new Error('Failed to save credential.', { cause: error });
  }
}

export async function removeSavedPassword(userId: number, passwordId: number) {
  try {
    await db
      .delete(savedPasswords)
      .where(and(eq(savedPasswords.id, passwordId), eq(savedPasswords.userId, userId)));
  } catch (error) {
    console.error('Database error in removeSavedPassword:', error);
    throw new Error('Failed to delete saved password.', { cause: error });
  }
}

export async function createDownloadRecord(
  userId: number,
  data: { filename: string; url: string; mimeType?: string; sizeBytes?: number; status?: string }
) {
  try {
    const rows = await db
      .insert(downloads)
      .values({
        userId,
        filename: data.filename,
        url: data.url,
        mimeType: data.mimeType ?? 'application/octet-stream',
        sizeBytes: data.sizeBytes ?? 0,
        status: data.status ?? 'completed',
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database error in createDownloadRecord:', error);
    throw new Error('Failed to record download.', { cause: error });
  }
}

export async function removeDownloadRecord(userId: number, downloadId: number) {
  try {
    await db
      .delete(downloads)
      .where(and(eq(downloads.id, downloadId), eq(downloads.userId, userId)));
  } catch (error) {
    console.error('Database error in removeDownloadRecord:', error);
    throw new Error('Failed to remove download record.', { cause: error });
  }
}
