import { GoogleGenAI } from "@google/genai";
import { config } from "../config.js";
import { logger } from "../utils/logger.js";
import { UpstreamError } from "../utils/errors.js";

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

const SYSTEM_PROMPT = `You are the answering engine for a personal knowledge inbox.
You are given a user question and numbered CONTEXT excerpts pulled from the user's own saved notes and pages.

Rules:
- Answer ONLY using the provided context. Do not use outside knowledge.
- If the context does not contain enough information to answer, say so plainly instead of guessing.
- Every claim in your answer must be traceable to at least one context excerpt.
- After each sentence or claim that relies on the context, cite it inline using the excerpt number in square brackets, e.g. [1] or [1][3].
- Be concise. Do not repeat the question back.`;

function buildContextBlock(chunks) {
  return chunks
    .map((c, i) => `[${i + 1}] (source: ${c.title || c.source || "note"})\n${c.content}`)
    .join("\n\n");
}

export async function answerQuestion(question, contextChunks) {
  const contextBlock = buildContextBlock(contextChunks);
  const userPrompt = `CONTEXT:\n${contextBlock}\n\nQUESTION: ${question}`;

  try {
const response = await ai.models.generateContent({
      model: config.chatModel,
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
      },
    });
    const text = response.text?.trim();
    if (!text) {
      throw new Error("Empty response from model");
    }
    return text;
  } catch (err) {
    logger.error({ err }, "Chat generation request failed");
    throw new UpstreamError("Failed to generate an answer", { cause: err.message });
  }
}
