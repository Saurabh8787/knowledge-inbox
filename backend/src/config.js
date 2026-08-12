import "dotenv/config";

function requireEnv(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    // Fail fast and loud at boot rather than on first request.
    // eslint-disable-next-line no-console
    console.error(`[config] Missing required env var: ${name}`);
    process.exit(1);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  geminiApiKey: requireEnv("GEMINI_API_KEY"),
  embeddingModel: process.env.EMBEDDING_MODEL ?? "gemini-embedding-001",
  embeddingDimensions: Number(process.env.EMBEDDING_DIMENSIONS ?? 768), // MRL-truncated; see README
chatModel: process.env.CHAT_MODEL ?? "gemini-flash-latest",
  dbPath: process.env.DB_PATH ?? "./data/knowledge-inbox.db",
  chunkSize: Number(process.env.CHUNK_SIZE ?? 800), // characters
  chunkOverlap: Number(process.env.CHUNK_OVERLAP ?? 120), // characters
  topK: Number(process.env.TOP_K ?? 5),
  maxUrlBytes: Number(process.env.MAX_URL_BYTES ?? 2_000_000), // 2MB cap on fetched pages
  fetchTimeoutMs: Number(process.env.FETCH_TIMEOUT_MS ?? 10_000),
};
