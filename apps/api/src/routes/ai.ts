import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/asyncHandler";
import { authOptional } from "../middleware/auth";
import {
  analyzeSentiment,
  extractKeywords,
  probabilityHint,
  summarizeMarket,
} from "../services/aiClient";

const router = Router();

const summSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});
router.post(
  "/summarize-market",
  authOptional,
  asyncHandler(async (req, res) => {
    const data = summSchema.parse(req.body);
    const out = await summarizeMarket(data);
    if (!out) {
      res.json({
        summary: `Forecast intelligence is currently offline; no AI summary available for "${data.title}".`,
        confidence: 0.5,
        keywords: [],
      });
      return;
    }
    res.json(out);
  })
);

const sentSchema = z.object({ text: z.string().min(1) });
router.post(
  "/sentiment",
  authOptional,
  asyncHandler(async (req, res) => {
    const out = await analyzeSentiment(sentSchema.parse(req.body).text);
    res.json(out ?? { label: "neutral", score: 0.5 });
  })
);

router.post(
  "/keywords",
  authOptional,
  asyncHandler(async (req, res) => {
    const out = await extractKeywords(sentSchema.parse(req.body).text);
    res.json(out ?? { keywords: [] });
  })
);

router.post(
  "/probability",
  authOptional,
  asyncHandler(async (req, res) => {
    const out = await probabilityHint(summSchema.parse(req.body));
    res.json(out ?? { probability: 0.5, rationale: "AI service offline." });
  })
);

export default router;
