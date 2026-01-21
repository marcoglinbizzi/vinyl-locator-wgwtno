import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq, and, or, like, ilike, type SQL } from 'drizzle-orm';
import * as schema from '../db/schema.js';
import type { App } from '../index.js';

interface DiscogsSearchResult {
  id: string;
  title: string;
  artist: string;
  year: number;
  coverUrl: string;
  genre: string;
}

interface DiscogsRelease {
  id: number;
  title: string;
  artists: Array<{ name: string }>;
  year: number;
  images: Array<{ uri: string; type: string }>;
  genres: string[];
}

interface ImportJob {
  jobId: string;
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  processedRows: number;
  totalRows: number;
  estimatedTimeRemaining: number;
  currentRow: number;
  startedAt: Date;
  completedAt: Date | null;
  errors: Array<{ row: number; error: string }>;
  duplicates: Array<{ row: number; artist: string; album: string; existingRecordId: string; message: string }>;
  imported: number;
  lastUpdateTime: number;
}

// In-memory job store
const importJobs = new Map<string, ImportJob>();

/**
 * Generate a unique job ID
 */
function generateJobId(): string {
  return `job_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Create a new import job
 */
function createJob(totalRows: number): ImportJob {
  const jobId = generateJobId();
  const job: ImportJob = {
    jobId,
    status: 'processing',
    progress: 0,
    processedRows: 0,
    totalRows,
    estimatedTimeRemaining: 0,
    currentRow: 0,
    startedAt: new Date(),
    completedAt: null,
    errors: [],
    duplicates: [],
    imported: 0,
    lastUpdateTime: Date.now(),
  };
  importJobs.set(jobId, job);
  return job;
}

/**
 * Update job progress
 */
function updateJobProgress(
  job: ImportJob,
  processedRows: number,
  imported: number,
  estimatedTimeRemaining: number
): void {
  job.processedRows = processedRows;
  job.imported = imported;
  job.progress = Math.round((processedRows / job.totalRows) * 100);
  job.estimatedTimeRemaining = estimatedTimeRemaining;
  job.currentRow = processedRows;
  job.lastUpdateTime = Date.now();
}

/**
 * Complete an import job
 */
function completeJob(job: ImportJob, success: boolean): void {
  job.status = success ? 'completed' : 'failed';
  job.completedAt = new Date();
  job.progress = 100;
  job.lastUpdateTime = Date.now();
  // Keep job in memory for 1 hour for status tracking
  setTimeout(() => {
    importJobs.delete(job.jobId);
  }, 3600000);
}

/**
 * Calculate estimated time remaining in seconds
 */
function calculateEstimatedTime(startTime: number, processedRows: number, totalRows: number): number {
  if (processedRows === 0) return 0;

  const elapsedMs = Date.now() - startTime;
  const avgTimePerRow = elapsedMs / processedRows;
  const remainingRows = totalRows - processedRows;
  const estimatedRemainingMs = avgTimePerRow * remainingRows;

  return Math.ceil(estimatedRemainingMs / 1000);
}

/**
 * Detect CSV delimiter by analyzing the first line
 */
function detectDelimiter(firstLine: string): string {
  const delimiters = [',', ';', '\t', '|'];
  let maxCount = 0;
  let detectedDelimiter = ',';

  for (const delimiter of delimiters) {
    const count = firstLine.split(delimiter).length;
    if (count > maxCount && count >= 3) {
      maxCount = count;
      detectedDelimiter = delimiter;
    }
  }

  return detectedDelimiter;
}

/**
 * Read file content and convert to string
 */
async function readFileContent(fileStream: NodeJS.ReadableStream): Promise<string> {
  const chunks: Buffer[] = [];

  return new Promise((resolve, reject) => {
    fileStream.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    fileStream.on('end', () => {
      let content = Buffer.concat(chunks).toString('utf-8');

      // Remove BOM if present
      if (content.charCodeAt(0) === 0xfeff) {
        content = content.slice(1);
      }

      resolve(content);
    });

    fileStream.on('error', reject);
  });
}

/**
 * Normalize column headers
 */
function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, '');
}

/**
 * Check if a value is an error indicator (#ERROR!)
 */
function isErrorValue(value: string | undefined): boolean {
  if (!value) return false;
  return value.trim().toLowerCase() === '#error!';
}

/**
 * Clean cell value - convert #ERROR! to empty string, otherwise return trimmed value
 */
function cleanCellValue(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (trimmed.toLowerCase() === '#error!') return '';
  return trimmed;
}

/**
 * Map CSV columns to expected field names
 */
function mapCsvColumns(headers: string[]): Record<string, number> {
  const normalizedHeaders = headers.map(normalizeHeader);
  const columnMap: Record<string, number> = {};

  // Define possible column name variations
  const artistColumns = ['artist', 'artistname', 'performer'];
  const albumColumns = ['album', 'albumname', 'title'];
  const locationColumns = ['location', 'where', 'shelf', 'storage'];
  const typeColumns = ['type', 'format', 'recordtype'];
  const genreColumns = ['genre', 'style', 'category'];
  const yearColumns = ['year', 'released', 'releasedate'];
  const discogsColumns = ['discogsid', 'discogs', 'discogsreleaseid'];
  const itunesYearColumns = ['itunesyear', 'appleyear'];
  const itunesGenreColumns = ['itunesgenre', 'applegenre'];
  const itunesCoverColumns = ['itunesartworkurl', 'appleartworkurl', 'itunescover'];
  const itunesAlbumUrlColumns = ['itunesalbumurl', 'applealbumurl', 'itunesurl', 'appleurl'];

  for (let i = 0; i < normalizedHeaders.length; i++) {
    const header = normalizedHeaders[i];

    if (artistColumns.includes(header)) columnMap.artist = i;
    else if (albumColumns.includes(header)) columnMap.album = i;
    else if (locationColumns.includes(header)) columnMap.location = i;
    else if (typeColumns.includes(header)) columnMap.type = i;
    else if (genreColumns.includes(header)) columnMap.genre = i;
    else if (yearColumns.includes(header)) columnMap.year = i;
    else if (discogsColumns.includes(header)) columnMap.discogsId = i;
    else if (itunesYearColumns.includes(header)) columnMap.itunesYear = i;
    else if (itunesGenreColumns.includes(header)) columnMap.itunesGenre = i;
    else if (itunesCoverColumns.includes(header)) columnMap.itunesCover = i;
    else if (itunesAlbumUrlColumns.includes(header)) columnMap.itunesAlbumUrl = i;
  }

  return columnMap;
}

async function searchDiscogs(artist: string, album: string): Promise<DiscogsSearchResult[]> {
  try {
    const query = `${artist} ${album}`.trim();
    const encodedQuery = encodeURIComponent(query);

    const response = await fetch(
      `https://api.discogs.com/database/search?q=${encodedQuery}&type=release&token=${process.env.DISCOGS_TOKEN || ''}`,
      {
        headers: {
          'User-Agent': 'VinylCollectionAPI/1.0',
        },
      }
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json() as { results?: Array<{ id: number; title: string; year: number; cover_image?: string; genre?: string[] }> };

    if (!data.results) {
      return [];
    }

    return data.results.slice(0, 10).map((result) => {
      const titleParts = result.title.split(' - ');
      const resultArtist = titleParts[0]?.trim() || '';
      const resultAlbum = titleParts[1]?.trim() || result.title;

      return {
        id: String(result.id),
        title: result.title,
        artist: resultArtist,
        year: result.year || 0,
        coverUrl: result.cover_image || '',
        genre: result.genre?.[0] || '',
      };
    });
  } catch (error) {
    return [];
  }
}

async function fetchDiscogsRelease(discogsId: string): Promise<{ coverUrl: string } | null> {
  try {
    const response = await fetch(
      `https://api.discogs.com/releases/${discogsId}?token=${process.env.DISCOGS_TOKEN || ''}`,
      {
        headers: {
          'User-Agent': 'VinylCollectionAPI/1.0',
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const release = await response.json() as DiscogsRelease;
    const coverImage = release.images?.find((img) => img.type === 'primary')?.uri || release.images?.[0]?.uri || '';

    return {
      coverUrl: coverImage,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Convert text to proper case (title case) with special handling for acronyms and common words
 * Examples: "the beatles" → "The Beatles", "ABBEY ROAD" → "Abbey Road", "LP" → "LP"
 */
function toProperCase(text: string): string {
  if (!text) return text;

  // Acronyms and special words that should remain uppercase
  const acronyms = new Set(['LP', 'EP', 'CD', 'DVD', 'USB', 'ID', 'URL', 'API', 'HTML', 'CSS', 'JS']);

  return text
    .split(/\s+/)
    .map((word) => {
      // Check if entire word is an acronym
      if (acronyms.has(word.toUpperCase())) {
        return word.toUpperCase();
      }

      // Handle words with internal capitals (like McCartney, McDonald's)
      if (/[a-z][A-Z]/.test(word)) {
        return word; // Preserve as-is if it has camelCase or similar
      }

      // Standard title case: first letter uppercase, rest lowercase
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * Check if a record with the same artist and album already exists (case-insensitive)
 */
async function findDuplicateRecord(
  db: App['db'],
  artist: string,
  album: string
): Promise<{ id: string } | null> {
  const normalizedArtist = artist.toLowerCase().trim();
  const normalizedAlbum = album.toLowerCase().trim();

  const existing = await db.query.records.findFirst({
    where: and(
      ilike(schema.records.artist, normalizedArtist),
      ilike(schema.records.album, normalizedAlbum)
    ),
  });

  return existing || null;
}

/**
 * Search for album artwork images
 * Uses Bing Image Search API or Unsplash as fallback
 */
async function searchAlbumImages(
  artist: string,
  album: string
): Promise<Array<{ url: string; thumbnail: string; title: string }>> {
  try {
    const query = `${artist} ${album} album cover`.trim();
    const encodedQuery = encodeURIComponent(query);

    // Try to use Bing Image Search API
    const bingKey = process.env.BING_SEARCH_KEY;
    if (bingKey) {
      try {
        const response = await fetch(
          `https://api.bing.microsoft.com/v7.0/images/search?q=${encodedQuery}&count=10`,
          {
            headers: {
              'Ocp-Apim-Subscription-Key': bingKey,
            },
          }
        );

        if (response.ok) {
          const data = await response.json() as {
            value?: Array<{
              contentUrl: string;
              thumbnailUrl: string;
              name: string;
            }>;
          };

          if (data.value && data.value.length > 0) {
            return data.value.slice(0, 10).map((img) => ({
              url: img.contentUrl,
              thumbnail: img.thumbnailUrl,
              title: img.name,
            }));
          }
        }
      } catch (error) {
        // Fall through to Unsplash
      }
    }

    // Fallback: Use Unsplash API
    const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;
    if (unsplashKey) {
      try {
        const response = await fetch(
          `https://api.unsplash.com/search/photos?query=${encodedQuery}&per_page=10&client_id=${unsplashKey}`
        );

        if (response.ok) {
          const data = await response.json() as {
            results?: Array<{
              urls: { regular: string; thumb: string };
              alt_description: string;
            }>;
          };

          if (data.results && data.results.length > 0) {
            return data.results.slice(0, 10).map((img) => ({
              url: img.urls.regular,
              thumbnail: img.urls.thumb,
              title: img.alt_description || `${artist} - ${album}`,
            }));
          }
        }
      } catch (error) {
        // Fall through to placeholder
      }
    }

    // Fallback: Return placeholder images
    return [
      {
        url: `https://via.placeholder.com/400x400?text=${encodeURIComponent(artist)}&text=${encodeURIComponent(album)}`,
        thumbnail: `https://via.placeholder.com/150x150?text=${encodeURIComponent(artist)}&text=${encodeURIComponent(album)}`,
        title: `${artist} - ${album}`,
      },
    ];
  } catch (error) {
    // Return empty array on error
    return [];
  }
}

export function register(app: App, fastify: FastifyInstance) {
  // GET /api/records - Returns all records with optional filtering
  fastify.get(
    '/records',
    {
      schema: {
        description: 'Get all records with optional filtering',
        tags: ['records'],
        querystring: {
          type: 'object',
          properties: {
            search: { type: 'string', description: 'Search artist and album' },
            location: { type: 'string', description: 'Filter by location' },
            genre: { type: 'string', description: 'Filter by genre' },
            year: { type: 'string', description: 'Filter by year' },
            artist: { type: 'string', description: 'Filter by artist' },
            type: { type: 'string', description: 'Filter by type' },
          },
        },
        response: {
          200: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                artist: { type: 'string' },
                album: { type: 'string' },
                year: { type: 'integer' },
                genre: { type: 'string' },
                location: { type: 'string' },
                type: { type: 'string' },
                discogsId: { type: 'string' },
                coverUrl: { type: 'string' },
                itunesAlbumUrl: { type: 'string' },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { search, location, genre, year, artist, type } = request.query as {
        search?: string;
        location?: string;
        genre?: string;
        year?: string;
        artist?: string;
        type?: string;
      };

      app.logger.info(
        { search, location, genre, year, artist, type },
        'Fetching records with filters'
      );

      const conditions: SQL<unknown>[] = [];

      if (search) {
        conditions.push(
          or(
            ilike(schema.records.artist, `%${search}%`),
            ilike(schema.records.album, `%${search}%`)
          )
        );
      }

      if (location) {
        conditions.push(eq(schema.records.location, location));
      }

      if (genre) {
        conditions.push(eq(schema.records.genre, genre));
      }

      if (year) {
        conditions.push(eq(schema.records.year, parseInt(year, 10)));
      }

      if (artist) {
        conditions.push(ilike(schema.records.artist, `%${artist}%`));
      }

      if (type) {
        conditions.push(eq(schema.records.type, type));
      }

      let records;

      if (conditions.length > 0) {
        records = await app.db.select().from(schema.records).where(and(...conditions));
      } else {
        records = await app.db.select().from(schema.records);
      }
      app.logger.info({ count: records.length }, 'Records fetched successfully');
      return records;
    }
  );

  // POST /api/records - Create new record
  fastify.post(
    '/records',
    {
      schema: {
        description: 'Create a new record',
        tags: ['records'],
        body: {
          type: 'object',
          required: ['artist', 'album', 'location'],
          properties: {
            artist: { type: 'string' },
            album: { type: 'string' },
            year: { type: 'integer' },
            genre: { type: 'string' },
            location: { type: 'string' },
            type: { type: 'string' },
            discogsId: { type: 'string' },
            itunesAlbumUrl: { type: 'string' },
          },
        },
        response: {
          201: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              artist: { type: 'string' },
              album: { type: 'string' },
              year: { type: 'integer' },
              genre: { type: 'string' },
              location: { type: 'string' },
              type: { type: 'string' },
              discogsId: { type: 'string' },
              coverUrl: { type: 'string' },
              itunesAlbumUrl: { type: 'string' },
              createdAt: { type: 'string' },
              updatedAt: { type: 'string' },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Body: {
          artist: string;
          album: string;
          year?: number;
          genre?: string;
          location: string;
          type?: string;
          discogsId?: string;
          itunesAlbumUrl?: string;
        };
      }>,
      reply: FastifyReply
    ) => {
      const { artist, album, year, genre, location, type, discogsId, itunesAlbumUrl } = request.body;

      app.logger.info(
        { artist, album, location, discogsId, itunesAlbumUrl },
        'Creating new record'
      );

      let coverUrl: string | null = null;

      if (discogsId) {
        const discogsData = await fetchDiscogsRelease(discogsId);
        if (discogsData) {
          coverUrl = discogsData.coverUrl;
        }
      }

      const [newRecord] = await app.db
        .insert(schema.records)
        .values({
          artist,
          album,
          year: year || null,
          genre: genre || null,
          location,
          type: type || null,
          discogsId: discogsId || null,
          coverUrl: coverUrl || null,
          itunesAlbumUrl: itunesAlbumUrl || null,
        })
        .returning();

      app.logger.info({ recordId: newRecord.id }, 'Record created successfully');
      reply.status(201);
      return newRecord;
    }
  );

  // PUT /api/records/:id - Update record
  fastify.put(
    '/records/:id',
    {
      schema: {
        description: 'Update an existing record',
        tags: ['records'],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' },
          },
        },
        body: {
          type: 'object',
          properties: {
            artist: { type: 'string' },
            album: { type: 'string' },
            year: { type: 'integer' },
            genre: { type: 'string' },
            location: { type: 'string' },
            type: { type: 'string' },
            discogsId: { type: 'string' },
            itunesAlbumUrl: { type: 'string' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              artist: { type: 'string' },
              album: { type: 'string' },
              year: { type: 'integer' },
              genre: { type: 'string' },
              location: { type: 'string' },
              type: { type: 'string' },
              discogsId: { type: 'string' },
              coverUrl: { type: 'string' },
              itunesAlbumUrl: { type: 'string' },
              createdAt: { type: 'string' },
              updatedAt: { type: 'string' },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Params: { id: string };
        Body: {
          artist?: string;
          album?: string;
          year?: number;
          genre?: string;
          location?: string;
          type?: string;
          discogsId?: string;
          itunesAlbumUrl?: string;
        };
      }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;
      const { artist, album, year, genre, location, type, discogsId, itunesAlbumUrl } = request.body;

      app.logger.info({ recordId: id }, 'Updating record');

      const updateData: Record<string, unknown> = {};

      if (artist !== undefined) updateData.artist = artist;
      if (album !== undefined) updateData.album = album;
      if (year !== undefined) updateData.year = year;
      if (genre !== undefined) updateData.genre = genre;
      if (location !== undefined) updateData.location = location;
      if (type !== undefined) updateData.type = type;
      if (discogsId !== undefined) updateData.discogsId = discogsId;
      if (itunesAlbumUrl !== undefined) updateData.itunesAlbumUrl = itunesAlbumUrl;

      let coverUrl: string | null | undefined;

      if (discogsId) {
        const discogsData = await fetchDiscogsRelease(discogsId);
        if (discogsData) {
          coverUrl = discogsData.coverUrl;
          updateData.coverUrl = coverUrl;
        }
      }

      const [updated] = await app.db
        .update(schema.records)
        .set(updateData)
        .where(eq(schema.records.id, id))
        .returning();

      if (!updated) {
        app.logger.warn({ recordId: id }, 'Record not found for update');
        reply.status(404);
        return { error: 'Record not found' };
      }

      app.logger.info({ recordId: id }, 'Record updated successfully');
      return updated;
    }
  );

  // DELETE /api/records/:id - Delete record
  fastify.delete(
    '/records/:id',
    {
      schema: {
        description: 'Delete a record',
        tags: ['records'],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Params: { id: string };
      }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;

      app.logger.info({ recordId: id }, 'Deleting record');

      await app.db.delete(schema.records).where(eq(schema.records.id, id));

      app.logger.info({ recordId: id }, 'Record deleted successfully');
      return { success: true };
    }
  );

  // GET /api/locations - Returns unique locations with record counts
  fastify.get(
    '/locations',
    {
      schema: {
        description: 'Get all unique locations with record counts',
        tags: ['records'],
        response: {
          200: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                location: { type: 'string' },
                count: { type: 'integer' },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      app.logger.info('Fetching locations');

      const allRecords = await app.db.select().from(schema.records);
      const locationMap = new Map<string, number>();

      for (const record of allRecords) {
        const count = locationMap.get(record.location) || 0;
        locationMap.set(record.location, count + 1);
      }

      const locations = Array.from(locationMap.entries()).map(([location, count]) => ({
        location,
        count,
      }));

      app.logger.info({ count: locations.length }, 'Locations fetched successfully');
      return locations;
    }
  );

  // GET /api/discogs/search - Search Discogs for releases
  fastify.get(
    '/discogs/search',
    {
      schema: {
        description: 'Search Discogs for releases',
        tags: ['discogs'],
        querystring: {
          type: 'object',
          required: ['artist', 'album'],
          properties: {
            artist: { type: 'string' },
            album: { type: 'string' },
          },
        },
        response: {
          200: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                artist: { type: 'string' },
                year: { type: 'integer' },
                coverUrl: { type: 'string' },
                genre: { type: 'string' },
              },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Querystring: {
          artist: string;
          album: string;
        };
      }>,
      reply: FastifyReply
    ) => {
      const { artist, album } = request.query;

      app.logger.info({ artist, album }, 'Searching Discogs');

      const results = await searchDiscogs(artist, album);

      app.logger.info({ count: results.length }, 'Discogs search completed');
      return results;
    }
  );

  // POST /api/records/:id/fetch-discogs - Fetch and update record with Discogs data
  fastify.post(
    '/records/:id/fetch-discogs',
    {
      schema: {
        description: 'Fetch and update record with Discogs data',
        tags: ['records'],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              artist: { type: 'string' },
              album: { type: 'string' },
              year: { type: 'integer' },
              genre: { type: 'string' },
              location: { type: 'string' },
              discogsId: { type: 'string' },
              coverUrl: { type: 'string' },
              createdAt: { type: 'string' },
              updatedAt: { type: 'string' },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Params: { id: string };
      }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;

      app.logger.info({ recordId: id }, 'Fetching Discogs data for record');

      const record = await app.db.query.records.findFirst({
        where: eq(schema.records.id, id),
      });

      if (!record) {
        app.logger.warn({ recordId: id }, 'Record not found');
        reply.status(404);
        return { error: 'Record not found' };
      }

      if (!record.discogsId) {
        app.logger.warn({ recordId: id }, 'Record does not have a Discogs ID');
        reply.status(400);
        return { error: 'Record does not have a Discogs ID' };
      }

      const discogsData = await fetchDiscogsRelease(record.discogsId);

      if (!discogsData) {
        app.logger.warn(
          { recordId: id, discogsId: record.discogsId },
          'Failed to fetch Discogs data'
        );
        reply.status(400);
        return { error: 'Failed to fetch Discogs data' };
      }

      const [updated] = await app.db
        .update(schema.records)
        .set({ coverUrl: discogsData.coverUrl })
        .where(eq(schema.records.id, id))
        .returning();

      app.logger.info(
        { recordId: id, coverUrl: discogsData.coverUrl },
        'Discogs data fetched and record updated'
      );
      return updated;
    }
  );

  // GET /api/records/import-status/:jobId - Get import job status
  fastify.get(
    '/records/import-status/:jobId',
    {
      schema: {
        description: 'Get import job status and progress',
        tags: ['records'],
        params: {
          type: 'object',
          required: ['jobId'],
          properties: {
            jobId: { type: 'string' },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              jobId: { type: 'string' },
              status: { type: 'string', enum: ['processing', 'completed', 'failed'] },
              progress: { type: 'integer' },
              processedRows: { type: 'integer' },
              totalRows: { type: 'integer' },
              estimatedTimeRemaining: { type: 'integer' },
              currentRow: { type: 'integer' },
              imported: { type: 'integer' },
              startedAt: { type: 'string' },
              completedAt: { type: 'string' },
              errors: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    row: { type: 'integer' },
                    error: { type: 'string' },
                  },
                },
              },
              duplicates: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    row: { type: 'integer' },
                    artist: { type: 'string' },
                    album: { type: 'string' },
                    existingRecordId: { type: 'string' },
                    message: { type: 'string' },
                  },
                },
              },
            },
          },
          404: {
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Params: { jobId: string };
      }>,
      reply: FastifyReply
    ) => {
      const { jobId } = request.params;

      app.logger.info({ jobId }, 'Fetching import job status');

      const job = importJobs.get(jobId);

      if (!job) {
        app.logger.warn({ jobId }, 'Import job not found');
        reply.status(404);
        return { error: 'Import job not found' };
      }

      return {
        jobId: job.jobId,
        status: job.status,
        progress: job.progress,
        processedRows: job.processedRows,
        totalRows: job.totalRows,
        estimatedTimeRemaining: job.estimatedTimeRemaining,
        currentRow: job.currentRow,
        imported: job.imported,
        startedAt: job.startedAt.toISOString(),
        completedAt: job.completedAt?.toISOString() || null,
        errors: job.errors,
        duplicates: job.duplicates,
      };
    }
  );

  // POST /api/records/import-csv - Import records from CSV file
  fastify.post(
    '/records/import-csv',
    {
      schema: {
        description: 'Import records from a CSV file (async)',
        tags: ['records'],
        consumes: ['multipart/form-data'],
        response: {
          202: {
            type: 'object',
            properties: {
              jobId: { type: 'string' },
              totalRows: { type: 'integer' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      app.logger.info('Starting CSV import request');

      const data = await request.file();

      if (!data) {
        app.logger.warn('No file provided for CSV import');
        reply.status(400);
        return { error: 'No file provided' };
      }

      let job: ImportJob | null = null;
      let csvRecords: Array<{
        artist?: string;
        album?: string;
        year?: string;
        genre?: string;
        location?: string;
        type?: string;
        discogsId?: string;
        coverUrl?: string;
        itunesArtworkUrl?: string;
        itunesAlbumUrl?: string;
      }> = [];

      try {
        // Read file content
        const fileContent = await readFileContent(data.file);

        if (!fileContent.trim()) {
          app.logger.warn('CSV file is empty');
          reply.status(400);
          return { error: 'CSV file is empty' };
        }

        // Split by newlines and clean up
        const lines = fileContent.split('\n').map((line) => line.trim()).filter((line) => line.length > 0);

        if (lines.length < 2) {
          app.logger.warn('CSV file has no data rows');
          reply.status(400);
          return { error: 'CSV file must contain headers and at least one data row' };
        }

        // Detect delimiter from first line
        const delimiter = detectDelimiter(lines[0]);
        app.logger.info({ delimiter }, 'Detected CSV delimiter');

        // Parse CSV manually with detected delimiter
        let finalDelimiter = delimiter;
        let headers = lines[0].split(finalDelimiter).map((h) => h.trim());
        app.logger.debug({ headers, headerCount: headers.length, delimiter: finalDelimiter }, 'Raw CSV headers');

        // If we got too few columns, try alternative delimiters
        if (headers.length < 3) {
          app.logger.info(
            { headers, delimiter: finalDelimiter, headerCount: headers.length },
            'Too few columns detected, trying alternative delimiters'
          );

          const altDelimiters = [',', ';', '\t', '|'];
          for (const altDelim of altDelimiters) {
            if (altDelim === finalDelimiter) continue; // Skip the one we already tried

            const altHeaders = lines[0].split(altDelim).map((h) => h.trim());
            if (altHeaders.length >= 3) {
              const altColumnMap = mapCsvColumns(altHeaders);
              if (altColumnMap.artist !== undefined && altColumnMap.album !== undefined && altColumnMap.location !== undefined) {
                app.logger.info({ delimiter: altDelim, headerCount: altHeaders.length }, 'Found working alternative delimiter');
                finalDelimiter = altDelim;
                headers = altHeaders;
                break;
              }
            }
          }
        }

        const columnMap = mapCsvColumns(headers);
        app.logger.debug({ columnMap, headers }, 'Mapped columns');

        // Validate required columns exist (check for undefined, not falsy, since index 0 is valid)
        if (columnMap.artist === undefined || columnMap.album === undefined || columnMap.location === undefined) {
          const normalizedHeaders = headers.map(normalizeHeader);
          app.logger.warn(
            { columnMap, originalHeaders: headers, normalizedHeaders, delimiter: finalDelimiter },
            'CSV missing required columns after mapping'
          );
          reply.status(400);
          return { error: 'CSV must have columns: Artist, Album, and Location. Optional columns: Type, Genre, Year, DiscogsId' };
        }

        // Parse data rows
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          const columns = line.split(finalDelimiter).map((col) => col.trim());

          const record: any = {};

          // Map columns to fields - clean #ERROR! values
          if (columnMap.artist !== undefined) {
            const artistValue = cleanCellValue(columns[columnMap.artist]);
            if (artistValue) record.artist = artistValue;
          }
          if (columnMap.album !== undefined) {
            const albumValue = cleanCellValue(columns[columnMap.album]);
            if (albumValue) record.album = albumValue;
          }
          if (columnMap.location !== undefined) {
            const locationValue = cleanCellValue(columns[columnMap.location]);
            if (locationValue) record.location = locationValue;
          }
          if (columnMap.type !== undefined) {
            const typeValue = cleanCellValue(columns[columnMap.type]);
            if (typeValue) record.type = typeValue;
          }

          // Handle genre and year - iTunes data takes priority
          let genre = '';
          let year = '';

          if (columnMap.genre !== undefined) {
            genre = cleanCellValue(columns[columnMap.genre]);
          }
          if (columnMap.itunesGenre !== undefined) {
            const itunesGenre = cleanCellValue(columns[columnMap.itunesGenre]);
            if (itunesGenre) genre = itunesGenre; // iTunes genre takes priority
          }
          if (genre) record.genre = genre;

          if (columnMap.year !== undefined) {
            year = cleanCellValue(columns[columnMap.year]);
          }
          if (columnMap.itunesYear !== undefined) {
            const itunesYear = cleanCellValue(columns[columnMap.itunesYear]);
            if (itunesYear) year = itunesYear; // iTunes year takes priority
          }
          if (year) record.year = year;

          // Handle discogsId - clean #ERROR! values
          if (columnMap.discogsId !== undefined) {
            const discogsValue = cleanCellValue(columns[columnMap.discogsId]);
            if (discogsValue) record.discogsId = discogsValue;
          }

          // Handle cover URL - iTunes data takes priority, clean #ERROR! values
          if (columnMap.itunesCover !== undefined) {
            const itunesCover = cleanCellValue(columns[columnMap.itunesCover]);
            if (itunesCover) {
              record.coverUrl = itunesCover; // iTunes artwork takes priority
              record.itunesArtworkUrl = itunesCover; // Store it for internal reference
            }
          }

          // Handle iTunes album URL - clean #ERROR! values
          if (columnMap.itunesAlbumUrl !== undefined) {
            const itunesUrl = cleanCellValue(columns[columnMap.itunesAlbumUrl]);
            if (itunesUrl) record.itunesAlbumUrl = itunesUrl;
          }

          // Only add record if it has at least the required fields
          if (record.artist || record.album || record.location) {
            csvRecords.push(record);
          }
        }

        if (csvRecords.length === 0) {
          app.logger.warn('CSV file has no valid data rows');
          reply.status(400);
          return { error: 'CSV file contains no valid data rows' };
        }

        // Create the import job
        job = createJob(csvRecords.length);
        app.logger.info({ jobId: job.jobId, totalRows: csvRecords.length }, 'Import job created');

        // Return immediately with jobId
        reply.status(202);
      } catch (parseError) {
        app.logger.error({ err: parseError }, 'CSV parsing error');
        reply.status(400);
        return { error: 'Failed to parse CSV file. Please ensure it\'s a valid CSV with columns: Artist, Album, Location, Type' };
      }

      // Process asynchronously in the background
      (async () => {
        if (!job) {
          app.logger.error('Job not created, skipping async processing');
          return;
        }

        try {
          const startTime = Date.now();
          let imported = 0;

          for (let i = 0; i < csvRecords.length; i++) {
            const row = csvRecords[i];
            const rowNumber = i + 2; // +2 because CSV includes header row and 0-indexed

            try {
              // Validate required fields
              if (!row.artist || !row.artist.trim()) {
                job.errors.push({ row: rowNumber, error: 'Missing required field: artist' });
                continue;
              }

              if (!row.album || !row.album.trim()) {
                job.errors.push({ row: rowNumber, error: 'Missing required field: album' });
                continue;
              }

              if (!row.location || !row.location.trim()) {
                job.errors.push({ row: rowNumber, error: 'Missing required field: location' });
                continue;
              }

              // Apply proper case normalization to text fields
              const normalizedArtist = toProperCase(row.artist.trim());
              const normalizedAlbum = toProperCase(row.album.trim());
              const normalizedGenre = row.genre && row.genre.trim() ? toProperCase(row.genre.trim()) : null;
              const normalizedLocation = toProperCase(row.location.trim());
              const normalizedType = row.type && row.type.trim() ? toProperCase(row.type.trim()) : null;

              // Validate year if provided
              let year: number | null = null;
              if (row.year && row.year.trim()) {
                year = parseInt(row.year.trim(), 10);
                if (isNaN(year)) {
                  job.errors.push({ row: rowNumber, error: 'Invalid year value (must be a number)' });
                  updateJobProgress(job, i + 1, imported, calculateEstimatedTime(startTime, i + 1, csvRecords.length));
                  continue;
                }
              }

              // Check for duplicates (case-insensitive)
              const existingRecord = await findDuplicateRecord(app.db, normalizedArtist, normalizedAlbum);

              if (existingRecord) {
                job.duplicates.push({
                  row: rowNumber,
                  artist: normalizedArtist,
                  album: normalizedAlbum,
                  existingRecordId: existingRecord.id,
                  message: `Record with artist "${normalizedArtist}" and album "${normalizedAlbum}" already exists`,
                });
                app.logger.info(
                  { row: rowNumber, artist: normalizedArtist, album: normalizedAlbum, existingId: existingRecord.id },
                  'Duplicate record detected but still importing'
                );
              }

              // Determine final values with iTunes priority
              let finalCoverUrl: string | null = row.coverUrl && row.coverUrl.trim() ? row.coverUrl.trim() : null;
              let finalGenre = normalizedGenre;
              let finalYear = year;

              // If iTunes data was provided, it takes priority
              if (row.itunesArtworkUrl && row.itunesArtworkUrl.trim()) {
                finalCoverUrl = row.itunesArtworkUrl.trim();
              }

              // If no iTunes cover URL but we have a discogsId, fetch from Discogs
              if (!finalCoverUrl && row.discogsId && row.discogsId.trim()) {
                const discogsData = await fetchDiscogsRelease(row.discogsId.trim());
                if (discogsData) {
                  finalCoverUrl = discogsData.coverUrl;
                }
              }

              // Create record with normalized data and iTunes priority
              await app.db.insert(schema.records).values({
                artist: normalizedArtist,
                album: normalizedAlbum,
                year: finalYear,
                genre: finalGenre,
                location: normalizedLocation,
                type: normalizedType,
                discogsId: row.discogsId && row.discogsId.trim() ? row.discogsId.trim() : null,
                coverUrl: finalCoverUrl,
                itunesAlbumUrl: row.itunesAlbumUrl && row.itunesAlbumUrl.trim() ? row.itunesAlbumUrl.trim() : null,
              });

              imported++;
              app.logger.info(
                { row: rowNumber, artist: normalizedArtist, album: normalizedAlbum },
                'Record imported with case normalization'
              );
            } catch (error) {
              app.logger.error(
                { err: error, row: rowNumber },
                'Error importing record'
              );
              const errorMessage =
                error instanceof Error ? error.message : 'Unknown error';
              job.errors.push({ row: rowNumber, error: errorMessage });
            }

            // Update progress every row
            updateJobProgress(job, i + 1, imported, calculateEstimatedTime(startTime, i + 1, csvRecords.length));
          }

          completeJob(job, true);
          app.logger.info(
            { jobId: job.jobId, imported, errorCount: job.errors.length, duplicateCount: job.duplicates.length },
            'CSV import completed'
          );
        } catch (error) {
          app.logger.error({ jobId: job.jobId, err: error }, 'CSV import failed');
          completeJob(job, false);
        }
      })();

      if (!job) {
        reply.status(500);
        return { error: 'Failed to create import job' };
      }

      return {
        jobId: job.jobId,
        totalRows: csvRecords.length,
        message: 'Import started. Poll /api/records/import-status/:jobId for progress',
      };
    }
  );

  // DELETE /api/records/all - Delete all records
  fastify.delete(
    '/records/all',
    {
      schema: {
        description: 'Delete all records from the database',
        tags: ['records'],
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              deletedCount: { type: 'integer' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      app.logger.info('Deleting all records');

      try {
        // Get count before deletion
        const allRecords = await app.db.select().from(schema.records);
        const deletedCount = allRecords.length;

        // Delete all records
        await app.db.delete(schema.records);

        app.logger.info(
          { deletedCount },
          'All records deleted successfully'
        );

        return {
          success: true,
          deletedCount,
          message: `Successfully deleted ${deletedCount} record(s)`,
        };
      } catch (error) {
        app.logger.error({ err: error }, 'Failed to delete all records');
        reply.status(500);
        return { error: 'Failed to delete all records' };
      }
    }
  );

  // POST /api/records/scan-collection - Scan collection for Discogs data
  fastify.post(
    '/records/scan-collection',
    {
      schema: {
        description: 'Scan collection and update records with Discogs data',
        tags: ['records'],
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              scanned: { type: 'integer' },
              updated: { type: 'integer' },
              skipped: { type: 'integer' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      app.logger.info('Starting collection scan');

      try {
        // Fetch all records from the database
        const allRecords = await app.db.select().from(schema.records);
        app.logger.info({ totalRecords: allRecords.length }, 'Fetched all records for scanning');

        let scanned = 0;
        let updated = 0;
        let skipped = 0;

        // Process each record
        for (const record of allRecords) {
          try {
            // Skip if already has discogsId or coverUrl
            if (record.discogsId && record.coverUrl) {
              app.logger.debug(
                { recordId: record.id, artist: record.artist, album: record.album },
                'Record already has Discogs data, skipping'
              );
              skipped++;
              continue;
            }

            // Need artist and album to search
            if (!record.artist || !record.album) {
              app.logger.debug(
                { recordId: record.id },
                'Record missing artist or album, skipping'
              );
              skipped++;
              continue;
            }

            scanned++;

            // Search Discogs for this record
            app.logger.info(
              { recordId: record.id, artist: record.artist, album: record.album },
              'Searching Discogs for record'
            );

            const searchResults = await searchDiscogs(record.artist, record.album);

            if (searchResults.length === 0) {
              app.logger.info(
                { recordId: record.id, artist: record.artist, album: record.album },
                'No Discogs results found for record'
              );
              continue;
            }

            // Use the first/best match
            const bestMatch = searchResults[0];
            app.logger.info(
              {
                recordId: record.id,
                discogsId: bestMatch.id,
                title: bestMatch.title,
              },
              'Found Discogs match'
            );

            // Update the record with Discogs data
            const [updatedRecord] = await app.db
              .update(schema.records)
              .set({
                discogsId: bestMatch.id,
                coverUrl: bestMatch.coverUrl,
              })
              .where(eq(schema.records.id, record.id))
              .returning();

            updated++;
            app.logger.info(
              { recordId: record.id, discogsId: bestMatch.id, coverUrl: bestMatch.coverUrl },
              'Record updated with Discogs data'
            );
          } catch (recordError) {
            app.logger.error(
              { recordId: record.id, err: recordError },
              'Error scanning record'
            );
            // Continue with next record on error
            continue;
          }
        }

        app.logger.info(
          { scanned, updated, skipped, total: allRecords.length },
          'Collection scan completed'
        );

        return {
          success: true,
          scanned,
          updated,
          skipped,
          message: `Scan completed: ${scanned} scanned, ${updated} updated, ${skipped} skipped`,
        };
      } catch (error) {
        app.logger.error({ err: error }, 'Collection scan failed');
        reply.status(500);
        return { error: 'Failed to scan collection' };
      }
    }
  );

  // GET /api/records/search-images - Search for album artwork images
  fastify.get(
    '/records/search-images',
    {
      schema: {
        description: 'Search for album artwork images',
        tags: ['records'],
        querystring: {
          type: 'object',
          required: ['artist', 'album'],
          properties: {
            artist: { type: 'string', description: 'Artist name' },
            album: { type: 'string', description: 'Album name' },
          },
        },
        response: {
          200: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                url: { type: 'string', description: 'Full size image URL' },
                thumbnail: { type: 'string', description: 'Thumbnail image URL' },
                title: { type: 'string', description: 'Image title or description' },
              },
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Querystring: {
          artist: string;
          album: string;
        };
      }>,
      reply: FastifyReply
    ) => {
      const { artist, album } = request.query;

      app.logger.info({ artist, album }, 'Searching for album artwork images');

      try {
        const images = await searchAlbumImages(artist, album);

        app.logger.info(
          { artist, album, imageCount: images.length },
          'Album artwork search completed'
        );

        return images;
      } catch (error) {
        app.logger.error(
          { artist, album, err: error },
          'Failed to search album artwork'
        );
        // Return empty array instead of error so frontend can handle gracefully
        return [];
      }
    }
  );
}
