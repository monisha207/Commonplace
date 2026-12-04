import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface FieldMappingEntry {
  targetField: string;
  sourcePath: string;
  transform: string;
}

export interface QuoteRecord {
  id: number;
  quote: string;
  author: string;
  source: string;
  endpointUrl: string;
  externalId: string | null;
  tags: string[];
  rawPayload: unknown;
  fieldMapping: FieldMappingEntry[];
  latencyMs: number;
  httpStatus: number;
  isFavorite: boolean;
  createdAt: string;
}

export interface NewQuoteInput {
  quote: string;
  author: string;
  source: string;
  endpointUrl: string;
  externalId: string | null;
  tags: string[];
  rawPayload: unknown;
  fieldMapping: FieldMappingEntry[];
  latencyMs: number;
  httpStatus: number;
}

export interface HistoryStats {
  totalCount: number;
  favoriteCount: number;
  distinctAuthors: number;
  activeSources: number;
}

interface QuoteRow {
  id: number;
  quote: string;
  author: string;
  source: string;
  endpoint_url: string;
  external_id: string | null;
  tags: string;
  raw_payload: string;
  field_mapping: string;
  latency_ms: number;
  http_status: number;
  is_favorite: number;
  created_at: string;
}

const dataDir = path.resolve(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'quotes.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote TEXT NOT NULL,
    author TEXT NOT NULL,
    source TEXT NOT NULL,
    endpoint_url TEXT NOT NULL,
    external_id TEXT,
    tags TEXT NOT NULL DEFAULT '[]',
    raw_payload TEXT NOT NULL,
    field_mapping TEXT NOT NULL,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    http_status INTEGER NOT NULL DEFAULT 200,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_quotes_created_at ON quotes(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_quotes_favorite ON quotes(is_favorite);
  CREATE INDEX IF NOT EXISTS idx_quotes_source ON quotes(source);
`);

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapRowToRecord(row: QuoteRow): QuoteRecord {
  return {
    id: row.id,
    quote: row.quote,
    author: row.author,
    source: row.source,
    endpointUrl: row.endpoint_url,
    externalId: row.external_id,
    tags: safeJsonParse<string[]>(row.tags, []),
    rawPayload: safeJsonParse<unknown>(row.raw_payload, {}),
    fieldMapping: safeJsonParse<FieldMappingEntry[]>(row.field_mapping, []),
    latencyMs: row.latency_ms,
    httpStatus: row.http_status,
    isFavorite: row.is_favorite === 1,
    createdAt: row.created_at,
  };
}

const insertStmt = db.prepare(`
  INSERT INTO quotes (
    quote,
    author,
    source,
    endpoint_url,
    external_id,
    tags,
    raw_payload,
    field_mapping,
    latency_ms,
    http_status
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const getByIdStmt = db.prepare(`SELECT * FROM quotes WHERE id = ?`);

export function insertQuote(input: NewQuoteInput): QuoteRecord {
  const result = insertStmt.run(
    input.quote,
    input.author,
    input.source,
    input.endpointUrl,
    input.externalId,
    JSON.stringify(input.tags),
    JSON.stringify(input.rawPayload),
    JSON.stringify(input.fieldMapping),
    input.latencyMs,
    input.httpStatus
  );
  const insertedId = Number(result.lastInsertRowid);
  const row = getByIdStmt.get(insertedId) as unknown as QuoteRow;
  return mapRowToRecord(row);
}

export interface ListQuotesFilter {
  search?: string;
  favoritesOnly?: boolean;
  source?: string;
}

export function listQuotes(filter: ListQuotesFilter = {}): QuoteRecord[] {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filter.favoritesOnly) {
    conditions.push('is_favorite = 1');
  }

  if (filter.source && filter.source !== 'all') {
    conditions.push('source = ?');
    params.push(filter.source);
  }

  if (filter.search && filter.search.trim().length > 0) {
    const pattern = `%${filter.search.trim()}%`;
    conditions.push('(quote LIKE ? OR author LIKE ? OR tags LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const query = `SELECT * FROM quotes ${whereClause} ORDER BY id DESC`;
  const stmt = db.prepare(query);
  const rows = stmt.all(...params) as unknown as QuoteRow[];
  return rows.map(mapRowToRecord);
}

const statsStmt = db.prepare(`
  SELECT
    COUNT(*) AS totalCount,
    COALESCE(SUM(is_favorite), 0) AS favoriteCount,
    COUNT(DISTINCT author) AS distinctAuthors,
    COUNT(DISTINCT source) AS activeSources
  FROM quotes
`);

export function getHistoryStats(): HistoryStats {
  const row = statsStmt.get() as unknown as {
    totalCount: number;
    favoriteCount: number;
    distinctAuthors: number;
    activeSources: number;
  };
  return {
    totalCount: Number(row.totalCount ?? 0),
    favoriteCount: Number(row.favoriteCount ?? 0),
    distinctAuthors: Number(row.distinctAuthors ?? 0),
    activeSources: Number(row.activeSources ?? 0),
  };
}

const updateFavoriteStmt = db.prepare(`UPDATE quotes SET is_favorite = ? WHERE id = ?`);

export function setQuoteFavorite(id: number, isFavorite: boolean): QuoteRecord | null {
  const existing = getByIdStmt.get(id) as unknown as QuoteRow | undefined;
  if (!existing) {
    return null;
  }
  updateFavoriteStmt.run(isFavorite ? 1 : 0, id);
  const updated = getByIdStmt.get(id) as unknown as QuoteRow;
  return mapRowToRecord(updated);
}

const deleteByIdStmt = db.prepare(`DELETE FROM quotes WHERE id = ?`);

export function deleteQuoteById(id: number): boolean {
  const result = deleteByIdStmt.run(id);
  return Number(result.changes) > 0;
}

const clearAllStmt = db.prepare(`DELETE FROM quotes`);

export function clearAllQuotes(): void {
  clearAllStmt.run();
}
