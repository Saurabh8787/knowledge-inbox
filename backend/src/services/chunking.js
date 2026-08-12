import { config } from "../config.js";

/**
 * Chunking strategy: paragraph-aware sliding window.
 *
 * Rationale (see README for the full tradeoff writeup):
 * - We split on paragraph boundaries first so we don't cut sentences in
 *   half mid-thought when possible.
 * - Paragraphs are then packed into ~chunkSize-character windows, so short
 *   paragraphs get merged (avoids tiny, low-signal chunks) and long
 *   paragraphs get split (avoids chunks too large for good retrieval
 *   precision or that blow the embedding context).
 * - A character-based overlap is kept between consecutive chunks so an
 *   answer-bearing sentence that sits on a boundary isn't lost entirely
 *   from every chunk's context.
 * - Character length (not tokens) is used as the unit because it's simple,
 *   deterministic, and "good enough" at this scale — see README.
 */
export function chunkText(text, { chunkSize = config.chunkSize, overlap = config.chunkOverlap } = {}) {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const paragraphs = normalized
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = [];
  let current = "";

  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };

  for (const paragraph of paragraphs) {
    // Paragraph alone is bigger than a chunk: hard-split it on its own.
    if (paragraph.length > chunkSize) {
      flush();
      for (let i = 0; i < paragraph.length; i += chunkSize - overlap) {
        chunks.push(paragraph.slice(i, i + chunkSize).trim());
      }
      continue;
    }

    if (current.length + paragraph.length + 2 > chunkSize) {
      flush();
      current = paragraph;
    } else {
      current = current ? `${current}\n\n${paragraph}` : paragraph;
    }
  }
  flush();

  // Apply a light character overlap between adjacent chunks for context
  // continuity, without re-running the whole packing algorithm.
  return chunks.map((chunk, i) => {
    if (i === 0 || overlap <= 0) return chunk;
    const prevTail = chunks[i - 1].slice(-overlap);
    return `${prevTail}\n${chunk}`;
  });
}
