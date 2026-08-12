import { loadAllChunksWithEmbeddings } from "../db/index.js";
import { config } from "../config.js";
import { logger } from "../utils/logger.js";

/**
 * Vector store choice: in-memory cosine similarity over vectors persisted
 * in SQLite, rebuilt into a JS array on process start.
 *
 * Rationale (full tradeoff writeup in README):
 * - At single-user, low-thousands-of-chunks scale, a linear scan in memory
 *   is fast (sub-millisecond to a few ms) and requires zero extra
 *   infrastructure — no vector DB to run, deploy, or pay for.
 * - SQLite is still the source of truth (embeddings survive restarts);
 *   this module is a queryable cache on top of it, not instead of it.
 * - This does NOT scale past ~10-100k vectors or multiple processes — see
 *   README "what breaks at scale" for the point where pgvector / a
 *   managed vector DB becomes the right call.
 */
class InMemoryVectorStore {
  constructor() {
    this.vectors = []; // { id, itemId, chunkIndex, content, embedding, title, source, type }
  }

  load() {
    this.vectors = loadAllChunksWithEmbeddings();
    logger.info({ count: this.vectors.length }, "Vector index loaded into memory");
  }

  add(rows) {
    this.vectors.push(...rows);
  }

  search(queryEmbedding, topK = config.topK) {
    const scored = this.vectors.map((v) => ({
      ...v,
      score: cosineSimilarity(queryEmbedding, v.embedding),
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }

  get size() {
    return this.vectors.length;
  }
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export const vectorStore = new InMemoryVectorStore();
