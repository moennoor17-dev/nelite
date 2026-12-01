import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default(''),
  photoUrl: text('photo_url').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const bookmarks = pgTable('bookmarks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  folder: text('folder').default('Bookmarks Bar').notNull(),
  favicon: text('favicon').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const historyEntries = pgTable('history_entries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  favicon: text('favicon').default(''),
  visitCount: integer('visit_count').default(1).notNull(),
  visitedAt: timestamp('visited_at').defaultNow(),
});

export const browserSettings = pgTable('browser_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  theme: text('theme').default('light').notNull(),
  accentColor: text('accent_color').default('#1d4ed8').notNull(),
  searchEngine: text('search_engine').default('duckduckgo').notNull(),
  wallpaper: text('wallpaper').default('alpine').notNull(),
  showBookmarksBar: boolean('show_bookmarks_bar').default(true).notNull(),
  showHomeButton: boolean('show_home_button').default(true).notNull(),
  startupBehavior: text('startup_behavior').default('newtab').notNull(),
  safeBrowsing: text('safe_browsing').default('enhanced').notNull(),
  httpsOnly: boolean('https_only').default(true).notNull(),
  blockThirdPartyCookies: boolean('block_third_party_cookies').default(true).notNull(),
  doNotTrack: boolean('do_not_track').default(true).notNull(),
  defaultZoom: integer('default_zoom').default(100).notNull(),
  fontSize: text('font_size').default('medium').notNull(),
  flagsJson: text('flags_json').default('{}').notNull(),
  extensionsJson: text('extensions_json').default('[]').notNull(),
  shortcutsJson: text('shortcuts_json').default('[]').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const savedPasswords = pgTable('saved_passwords', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  siteUrl: text('site_url').notNull(),
  username: text('username').notNull(),
  passwordValue: text('password_value').notNull(),
  notes: text('notes').default(''),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const downloads = pgTable('downloads', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  filename: text('filename').notNull(),
  url: text('url').notNull(),
  mimeType: text('mime_type').default('application/octet-stream').notNull(),
  sizeBytes: integer('size_bytes').default(0).notNull(),
  status: text('status').default('completed').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  bookmarks: many(bookmarks),
  historyEntries: many(historyEntries),
  settings: one(browserSettings, {
    fields: [users.id],
    references: [browserSettings.userId],
  }),
  savedPasswords: many(savedPasswords),
  downloads: many(downloads),
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  user: one(users, {
    fields: [bookmarks.userId],
    references: [users.id],
  }),
}));

export const historyRelations = relations(historyEntries, ({ one }) => ({
  user: one(users, {
    fields: [historyEntries.userId],
    references: [users.id],
  }),
}));

export const settingsRelations = relations(browserSettings, ({ one }) => ({
  user: one(users, {
    fields: [browserSettings.userId],
    references: [users.id],
  }),
}));

export const passwordsRelations = relations(savedPasswords, ({ one }) => ({
  user: one(users, {
    fields: [savedPasswords.userId],
    references: [users.id],
  }),
}));

export const downloadsRelations = relations(downloads, ({ one }) => ({
  user: one(users, {
    fields: [downloads.userId],
    references: [users.id],
  }),
}));
