import express from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { config } from "./config.js";
import { logger } from "./utils/logger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { vectorStore } from "./services/vectorStore.js";
import ingestRouter from "./routes/ingest.js";
import itemsRouter from "./routes/items.js";
import queryRouter from "./routes/query.js";

// Build the in-memory vector index from whatever is already in SQLite
// before accepting traffic, so the first query after a restart is correct.
vectorStore.load();

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(pinoHttp({ logger }));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", indexedChunks: vectorStore.size });
});

app.use("/ingest", ingestRouter);
app.use("/items", itemsRouter);
app.use("/query", queryRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  logger.info({ port: config.port }, "Knowledge Inbox API listening");
});
