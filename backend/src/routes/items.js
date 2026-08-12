import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { getItems } from "../services/ingestionService.js";

const router = Router();

// GET /items — list all saved notes/URLs with basic metadata.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const items = getItems();
    res.status(200).json({ items, count: items.length });
  })
);

export default router;
