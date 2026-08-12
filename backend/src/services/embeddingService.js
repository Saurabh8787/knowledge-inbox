import { GoogleGenAI } from "@google/genai";
import { config } from "../config.js";
import { logger } from "../utils/logger.js";
import { UpstreamError } from "../utils/errors.js";

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

/**
 * Embed a batch of strings in one API call using Gemini's embedding model.
 * We truncate to `embeddingDimensions` (via Matryoshka Representation
 * Learning) instead of the full 3072-dim output — see README for the
 * quality/storage tradeoff.
 */
export async function embedTexts(texts) {
  if (texts.length === 0) return [];
  try {
    const response = await ai.models.embedContent({
      model: config.embeddingModel,
      contents: texts,
      config: { outputDimensionality: config.embeddingDimensions },
    });
    const embeddings = response.embeddings ?? [];
    if (embeddings.length !== texts.length) {
      throw new Error(`Expected ${texts.length} embeddings, got ${embeddings.length}`);
    }
    return embeddings.map((e) => e.values);
  } catch (err) {
    logger.error({ err }, "Embedding request failed");
    throw new UpstreamError("Failed to generate embeddings", { cause: err.message });
  }
}

export async function embedQuery(text) {
  const [embedding] = await embedTexts([text]);
  return embedding;
}
