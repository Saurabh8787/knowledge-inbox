# Knowledge Inbox

A minimal RAG app: save notes and URLs, ask questions over them, get answers
grounded in and cited to your own saved content.

- **Backend:** Node + Express, SQLite (`better-sqlite3`), Google Gemini API (free tier — embeddings + chat)
- **Frontend:** React (Vite) + Tailwind

## Quick start

### 1. Get a free Gemini API key

Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey), sign in with a Google
account, and click "Create API key." No credit card required. The free tier
covers this project comfortably (roughly 250 chat requests/day on
`gemini-2.5-flash`, plus a generous embedding quota — see
[ai.google.dev/gemini-api/docs/pricing](https://ai.google.dev/gemini-api/docs/pricing) for current limits).

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env and set GEMINI_API_KEY=AIza...
npm start          # or: npm run dev  (auto-restarts on change)
```

Runs on `http://localhost:4000`. Check `GET /health` to confirm it's up.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # defaults to http://localhost:4000, edit if needed
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`).

## API

| Method | Path      | Body                                | Notes |
|--------|-----------|--------------------------------------|-------|
| POST   | `/ingest` | `{ type: "note", content }` or `{ type: "url", source }` | Chunks, embeds, and stores the item. Returns `201` with `{ id, title, chunkCount }`. |
| GET    | `/items`  | –                                    | Lists saved items with metadata (no raw content, to keep the payload light). |
| POST   | `/query`  | `{ question, topK? }`                | Retrieves top-K relevant chunks and returns `{ answer, sources }`. |

All errors return `{ error: { code, message, details? } }` with a matching HTTP status
(`400` validation, `404` not found, `502` upstream/Gemini/fetch failure, `500` unexpected).

## How it works

```
POST /ingest (note or URL)
    │
    ├─ URL? → fetch page server-side → strip script/style/nav → extract text
    │
    ├─ chunk text (paragraph-aware sliding window, ~800 chars, 120 char overlap)
    ├─ embed each chunk (Gemini `gemini-embedding-001`, truncated to 768 dims)
    └─ persist chunks + embeddings in SQLite, push into in-memory vector index

POST /query { question }
    │
    ├─ embed the question
    ├─ cosine-similarity search the in-memory index → top-K chunks
    ├─ pass question + numbered chunks to the LLM (Gemini `gemini-2.5-flash`) with a
    │  prompt that requires inline [n] citations and forbids outside knowledge
    └─ return { answer, sources: [{ ref, title, source, snippet, score, ... }] }
```

## Tradeoff notes

### Chunking approach
Paragraph-aware sliding window: paragraphs are packed into ~800-character
chunks (short ones merged, long ones split), with a ~120-character overlap
between consecutive chunks. This is simple and deterministic, avoids cutting
sentences mid-thought where possible, and keeps chunks small enough for
precise retrieval while big enough to carry real context. Character length
(not token count) is used as the unit — good enough at this scale, and it
avoids a tokenizer dependency. A production system would likely move to
token-based sizing (to match the embedding/LLM context budget exactly) and
consider semantic/structural chunking (headings, sentence boundaries via an
NLP splitter) for long-form or structured content.

### Vector store choice
Embeddings are persisted in SQLite (source of truth, survives restarts) and
loaded into a plain JS array for cosine-similarity search at query time.
For a single-user app with a few thousand chunks, a linear scan is fast
(low milliseconds) and needs zero extra infrastructure. It intentionally
does **not** scale past roughly tens of thousands of vectors, or beyond a
single process — see below.

### What breaks at scale
- **In-memory linear scan** — O(n) per query and rebuilt fully on process
  start. Beyond ~50-100k chunks, or multiple server instances, this needs
  an actual ANN index (e.g. `pgvector` with an HNSW/IVFFlat index, or a
  managed vector DB like Pinecone/Qdrant).
- **Single SQLite file** — fine for one writer; will not survive multiple
  app instances behind a load balancer, and offers no built-in replication.
- **Full index rebuild on boot** (`loadAllChunksWithEmbeddings`) — becomes
  a slow, memory-heavy startup step as the corpus grows.
- **Synchronous ingest request** — `POST /ingest` embeds inline and the
  client waits for it. Large URLs or many chunks make this slow; at scale
  this becomes a background job (queue + worker) with the endpoint
  returning `202 Accepted` and a status to poll.
- **No auth / single-user** — every item and query is global. Multi-user
  needs auth, per-user scoping of items/chunks, and query-time filtering.
- **No rate limiting** on Gemini API calls — a burst of ingests or queries can
  hit rate limits or run up cost with no backpressure. This also matters
  sooner than usual here: the free Gemini tier caps daily/per-minute
  requests (see [pricing docs](https://ai.google.dev/gemini-api/docs/pricing)
  for current numbers), so heavy testing or real multi-user traffic will hit
  `429`s well before the app itself becomes the bottleneck. A paid Gemini
  key or a self-hosted model (Ollama) removes that ceiling.

### Production changes
- Move ingestion to a background queue (e.g. BullMQ/SQS) so `POST /ingest`
  returns immediately and large pages don't block the request.
- Swap the in-memory index for `pgvector` (or similar) once corpus size or
  multi-instance deployment demands it; keep the same `vectorStore`
  interface (`search`, `add`, `load`) so the rest of the app doesn't change.
- Add auth (even a simple API key or session) and scope all
  items/chunks/queries by user.
- Add retries/backoff around Gemini API calls, and a circuit breaker if the
  embedding/chat API is degraded.
- Stream the LLM answer to the client (SSE) instead of waiting for the
  full completion, for better perceived latency.
- Tighten the URL fetcher's SSRF guardrails (block private/internal IP
  ranges, re-validate after redirects, cap redirect count) before exposing
  it to untrusted input.
- Add request-level rate limiting and payload size limits per client.

### Debuggability
- Structured JSON logging via `pino` (`pino-http` per-request logs with a
  request id), pretty-printed in development.
- All thrown errors funnel through one `errorHandler` middleware, so every
  response has a consistent `{ error: { code, message } }` shape and a
  correct HTTP status (`400` invalid input, `404` unknown route, `502`
  upstream failure, `500` unexpected).
- Input validation (Zod) rejects bad requests before they reach any
  service code, with field-level error details.

### Code quality
- Clear separation of concerns: `routes/` (HTTP shape) → `services/`
  (business logic: chunking, embeddings, vector search, LLM, URL fetch,
  ingestion/query orchestration) → `db/` (persistence). No file mixes HTTP
  handling with business logic.
- Each service module has one job and is independently testable.
- Shared concerns (validation, async error handling, error classes) are
  centralized instead of repeated per-route.
