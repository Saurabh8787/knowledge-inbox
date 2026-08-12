import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { ingestItem } from "../services/ingestionService.js";

const router = Router();

const ingestSchema = z
  .object({
    type: z.enum(["note", "url"], {
      errorMap: () => ({ message: "type must be 'note' or 'url'" }),
    }),
    content: z.string().trim().min(1, "content must not be empty").max(200_000).optional(),
    source: z.string().trim().url("source must be a valid URL").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "note" && !data.content) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["content"], message: "content is required for notes" });
    }
    if (data.type === "url" && !data.source) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["source"], message: "source is required for URLs" });
    }
  });

// POST /ingest — add a text note or a URL to the knowledge base.
router.post(
  "/",
  validateBody(ingestSchema),
  asyncHandler(async (req, res) => {
    const { type, content, source } = req.body;
    const result = await ingestItem({ type, content, source });
    res.status(201).json({
      id: result.itemId,
      title: result.title,
      chunkCount: result.chunkCount,
    });
  })
);

export default router;
