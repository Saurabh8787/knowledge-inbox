import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { config } from "../config.js";
import { logger } from "../utils/logger.js";

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

export const db = new Database(config.dbPath);
db.pragma("journal_mode = WAL"); // safe for a single-writer, low-concurrency service

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('note', 'url')),
    source TEXT,                 -- original URL, NULL for plain notes
    title TEXT,
    raw_content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS chunks (
    id TEXT PRIMARY KEY,
    item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    embedding TEXT NOT NULL,     -- JSON-encoded float array
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_chunks_item_id ON chunks(item_id);
`);

logger.info({ dbPath: config.dbPath }, "SQLite ready");

// --- Items -

export function insertItem({ id, type, source, title, rawContent }) {
  db.prepare(
    `INSERT INTO items (id, type, source, title, raw_content) VALUES (?, ?, ?, ?, ?)`
  ).run(id, type, source ?? null, title ?? null, rawContent);
}

export function listItems() {
  return db
    .prepare(
      `SELECT id, type, source, title,
              length(raw_content) AS content_length,
              created_at
       FROM items ORDER BY created_at DESC`
    )
    .all();
}

export function getItem(id) {
  return db.prepare(`SELECT * FROM items WHERE id = ?`).get(id);
}

// --- Chunks ------------------------------------------------------------------

export function insertChunks(rows) {
  const stmt = db.prepare(
    `INSERT INTO chunks (id, item_id, chunk_index, content, embedding) VALUES (?, ?, ?, ?, ?)`
  );
  const insertMany = db.transaction((chunks) => {
    for (const c of chunks) {
      stmt.run(c.id, c.itemId, c.chunkIndex, c.content, JSON.stringify(c.embedding));
    }
  });
  insertMany(rows);
}


export function loadAllChunksWithEmbeddings() {
  return db
    .prepare(
      `SELECT c.id, c.item_id AS itemId, c.chunk_index AS chunkIndex, c.content, c.embedding,
              i.title, i.source, i.type
       FROM chunks c JOIN items i ON i.id = c.item_id`
    )
    .all()
    .map((row) => ({ ...row, embedding: JSON.parse(row.embedding) }));
}
