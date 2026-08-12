import { embedQuery } from "./embeddingService.js";
import { vectorStore } from "./vectorStore.js";
import { answerQuestion } from "./llmService.js";
import { logger } from "../utils/logger.js";

export async function runQuery(question, { topK } = {}) {
  if (vectorStore.size === 0) {
    return {
      answer: "There's nothing saved yet, so I don't have any content to answer from. Add a note or URL first.",
      sources: [],
    };
  }

  const queryEmbedding = await embedQuery(question);
  const matches = vectorStore.search(queryEmbedding, topK);

  const answer = await answerQuestion(question, matches);

  const sources = matches.map((m, i) => ({
    ref: i + 1,
    itemId: m.itemId,
    title: m.title,
    source: m.source,
    type: m.type,
    chunkIndex: m.chunkIndex,
    snippet: m.content.length > 280 ? `${m.content.slice(0, 280)}…` : m.content,
    score: Number(m.score.toFixed(4)),
  }));

  logger.info({ question, matchCount: matches.length }, "Query answered");
  return { answer, sources };
}
