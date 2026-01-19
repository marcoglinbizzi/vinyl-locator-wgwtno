import { pgTable, text, timestamp, uuid, integer } from 'drizzle-orm/pg-core';

export const records = pgTable('records', {
  id: uuid('id').primaryKey().defaultRandom(),
  artist: text('artist').notNull(),
  album: text('album').notNull(),
  year: integer('year'),
  genre: text('genre'),
  location: text('location').notNull(),
  type: text('type'),
  discogsId: text('discogs_id'),
  coverUrl: text('cover_url'),
  itunesAlbumUrl: text('itunes_album_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().$onUpdate(() => new Date()).notNull(),
});
