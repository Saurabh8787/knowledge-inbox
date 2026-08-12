import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { runQuery } from "../services/queryService.js";
import { config } from "../config.js";

const router = Router();

const querySchema = z.object({
  question: z.string().trim().min(1, "question must not be empty").max(2000),
  topK: z.number().int().positive().max(20).optional(),
});

// POST /query — ask a question over everything ingested so far.
router.post(
  "/",
  validateBody(querySchema),
  asyncHandler(async (req, res) => {
    const { question, topK } = req.body;
    const result = await runQuery(question, { topK: topK ?? config.topK });
    res.status(200).json(result);
  })
);

export default router;
