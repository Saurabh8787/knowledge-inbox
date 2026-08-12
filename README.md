# Knowledge Inbox

This is my submission for the Turium AI take-home — a small app for saving notes/URLs and asking questions over them using RAG (retrieval-augmented generation).

Stack: Node/Express on the backend, SQLite for storage, React + Tailwind on the frontend, and Google Gemini for embeddings and answering questions.

## Why Gemini and not OpenAI

The brief says "OpenAI or equivalent," so I went with Gemini since it has a genuinely free tier (no card needed) and it's plenty capable for this. Everything else about the design would work the same with OpenAI if you swapped the two service files — I kept that swap easy on purpose.

## Running it locally

You'll need Node 20 or newer. If you're on an older version you'll hit a `File is not defined` error on boot — that's a dependency issue, not a bug in my code, easiest fix is `nvm install 20 && nvm use 20`.

Get a free API key from https://aistudio.google.com/apikey — takes about 30 seconds, just sign in with Google and hit "Create API key."

Backend:

cd backend
npm install
cp .env.example .env

paste your key into GEMINI_API_KEY=

npm start

Should be running on port 4000. Hit `/health` to check.

Frontend:

cd frontend
npm install
cp .env.example .env
npm run dev

Opens on 5173 by default, already pointed at the backend.

## What's in here

backend/src/
routes/ - just the HTTP stuff, request in, response out
services/ - the actual logic: chunking, embeddings, search, calling the LLM, fetching URLs
db/ - SQLite setup
middleware/ - error handling + request validation
utils/ - logger, custom error types

frontend/src/
components/ - AddItemForm, ItemsList, QueryPanel, AnswerDisplay
hooks/ - useItems
api/ - fetch wrapper for talking to the backend


I kept routes and services separate on purpose — routes only deal with request/response shape, all the real logic lives in services so it's testable without spinning up Express.

## The three endpoints

`POST /ingest` — takes `{ type: "note", content }` or `{ type: "url", source }`. Chunks it, embeds it, saves it. Returns the new item's id and how many chunks it got split into.

`GET /items` — lists what you've saved, just metadata (not the full text, keeps the response small).

`POST /query` — takes a question, returns an answer plus the sources it used.

Errors all come back in the same shape (`{ error: { code, message } }`) with the status code you'd expect — 400 for bad input, 404 for wrong routes, 502 if Gemini or a URL fetch fails, 500 for anything unexpected.

## How the RAG part actually works

When you save something:
1. If it's a URL, fetch the page server-side and strip out scripts/nav/footer junk, just keep the text
2. Split it into chunks — I went with paragraph-aware chunking, roughly 800 characters each with some overlap between them so I'm not slicing a sentence in half at a chunk boundary
3. Send the chunks to Gemini to get embeddings
4. Save the chunks + their embeddings in SQLite, and also keep them in memory for fast search

When you ask a question:
1. Embed the question the same way
2. Compare it against everything in memory using cosine similarity, grab the top matches
3. Hand those chunks + your question to Gemini, telling it to only use what's in the chunks and to cite which one it's pulling from
4. Send back the answer along with the actual source snippets so you can check it

## Some of the calls I made, and why

**Chunking by characters instead of tokens** — simpler, no tokenizer dependency, and close enough for this use case. If I were doing this for real I'd probably switch to token-based sizing so it lines up exactly with the model's context window.

**Keeping the vector search in memory instead of using a real vector DB** — for one user with a few thousand chunks, just looping through and comparing embeddings is fast enough (we're talking milliseconds) and it means zero extra infrastructure to run. This obviously doesn't hold up once you're past tens of thousands of chunks or running more than one server — at that point you'd want something like pgvector or a dedicated vector database. I structured the vector store as its own module specifically so swapping it out later wouldn't touch anything else.

**SQLite as the source of truth** — the in-memory stuff is really just a cache that gets rebuilt from SQLite on startup. So a restart doesn't lose your data, but it does mean startup time grows with how much you've saved. Fine for a demo, not fine forever.

**Ingest is synchronous right now** — you send a URL, the server fetches it, chunks it, embeds it, and only then responds. For a big page that's a couple seconds of waiting. In a real version I'd move this to a background job and have the endpoint just kick off the work and return right away.

**No auth, single user** — wasn't in scope for this, but obviously the first thing to add if this became a real multi-user product.

**No rate limiting on my end** — Gemini's free tier already caps you, so if you hammer it you'll get a 429 back, and it'll show up in this app as a 502. Not elegant, but predictable.

## If I were actually shipping this

- Background queue for ingestion instead of doing it inline
- Swap in-memory search for pgvector once the data gets big
- Add real auth and scope everything per-user
- Stream the answer back instead of making people wait for the whole response
- Tighten up the URL fetcher — right now it blocks localhost but a real deployment needs more careful SSRF protection than that
- Add retries around the Gemini calls since they can flake occasionally

## Debugging / logs

Using pino for logging, so every request gets logged with a request id, and it's readable in dev (pretty-printed) vs structured JSON in prod. All errors go through one error-handling middleware so I'm not repeating try/catch logic everywhere, and every response has a consistent shape whether it succeeded or failed.

## If something breaks

**"File is not defined"** — you're on an old Node version, see above.

**404 saying a Gemini model "is no longer available"** — Google retires model names pretty often. I pointed the config at `gemini-flash-latest` instead of a specific dated model so this shouldn't happen, but if you've overridden `CHAT_MODEL` in your `.env`, just remove that line.

**429 from Gemini** — you've hit the free tier limit, just wait a bit or check your usage at aistudio.google.com.