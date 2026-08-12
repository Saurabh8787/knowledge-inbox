import { randomUUID } from "node:crypto";
import { insertItem, insertChunks, listItems } from "../db/index.js";
import { chunkText } from "./chunking.js";
import { embedTexts } from "./embeddingService.js";
import { vectorStore } from "./vectorStore.js";
import { fetchUrlContent } from "./urlFetcher.js";
import { logger } from "../utils/logger.js";

/**
 * Ingest one item (note or URL): resolve raw content, chunk it, embed the
 * chunks, persist everything, and add it to the live in-memory index so
 * it's queryable immediately without a restart.
 */
export async function ingestItem({ type, content, source }) {
  let rawContent = content;
  let title = null;

  if (type === "url") {
    const fetched = await fetchUrlContent(source);
    rawContent = fetched.text;
    title = fetched.title;
  }

  const itemId = randomUUID();
  insertItem({ id: itemId, type, source: type === "url" ? source : null, title, rawContent });

  const chunkTexts = chunkText(rawContent);
  if (chunkTexts.length === 0) {
    logger.warn({ itemId }, "Item produced zero chunks (empty content after normalization)");
    return { itemId, title, chunkCount: 0 };
  }

  const embeddings = await embedTexts(chunkTexts);

  const rows = chunkTexts.map((text, i) => ({
    id: randomUUID(),
    itemId,
    chunkIndex: i,
    content: text,
    embedding: embeddings[i],
  }));

  insertChunks(rows);
  vectorStore.add(rows.map((r) => ({ ...r, title, source, type })));

  logger.info({ itemId, type, chunkCount: rows.length }, "Item ingested");
  return { itemId, title, chunkCount: rows.length };
}

export function getItems() {
  return listItems();
}
