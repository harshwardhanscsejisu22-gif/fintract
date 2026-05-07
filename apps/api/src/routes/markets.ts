import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db";
import { BadRequest, Forbidden, NotFound } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { authOptional, authRequired } from "../middleware/auth";
import { probabilities } from "../services/amm";
import { summarizeMarket, probabilityHint } from "../services/aiClient";

const router = Router();

const listQuery = z.object({
  status: z.enum(["PENDING", "ACTIVE", "CLOSED", "RESOLVED", "REJECTED"]).optional(),
  category: z.string().optional(),
  search: z.string().optional(),
  sort: z.enum(["new", "trending", "expiring", "volume"]).default("trending"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

router.get(
  "/",
  authOptional,
  asyncHandler(async (req, res) => {
    const q = listQuery.parse(req.query);
    const where: Record<string, unknown> = {};
    where.status = q.status ?? "ACTIVE";
    if (q.category) where.category = { slug: q.category };
    if (q.search) {
      where.OR = [
        { title: { contains: q.search, mode: "insensitive" } },
        { description: { contains: q.search, mode: "insensitive" } },
      ];
    }
    const orderBy =
      q.sort === "new"
        ? { createdAt: "desc" as const }
        : q.sort === "expiring"
        ? { expiresAt: "asc" as const }
        : q.sort === "volume"
        ? { volume: "desc" as const }
        : [{ featured: "desc" as const }, { volume: "desc" as const }];

    const [items, total] = await Promise.all([
      prisma.market.findMany({
        where,
        orderBy,
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        include: {
          category: true,
          createdBy: { select: { id: true, username: true, avatarUrl: true } },
          _count: { select: { trades: true, comments: true } },
        },
      }),
      prisma.market.count({ where }),
    ]);
    res.json({
      items: items.map((m) => ({
        ...m,
        probabilities: probabilities({ yesShares: m.yesShares, noShares: m.noShares }),
      })),
      total,
      page: q.page,
      pageSize: q.pageSize,
    });
  })
);

router.get(
  "/categories",
  asyncHandler(async (_req, res) => {
    const cats = await prisma.category.findMany({ orderBy: { name: "asc" } });
    res.json({ categories: cats });
  })
);

router.get(
  "/trending",
  asyncHandler(async (_req, res) => {
    const items = await prisma.market.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ featured: "desc" }, { volume: "desc" }],
      take: 8,
      include: { category: true },
    });
    res.json({
      items: items.map((m) => ({
        ...m,
        probabilities: probabilities({ yesShares: m.yesShares, noShares: m.noShares }),
      })),
    });
  })
);

router.get(
  "/:id",
  authOptional,
  asyncHandler(async (req, res) => {
    const m = await prisma.market.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        createdBy: { select: { id: true, username: true, avatarUrl: true } },
        _count: { select: { trades: true, comments: true } },
      },
    });
    if (!m) throw NotFound("Market not found");

    const ticks = await prisma.priceTick.findMany({
      where: { marketId: m.id },
      orderBy: { createdAt: "asc" },
      take: 500,
    });
    const insights = await prisma.aiInsight.findMany({
      where: { marketId: m.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    let position = null;
    if (req.user) {
      position = await prisma.position.findUnique({
        where: { userId_marketId: { userId: req.user.sub, marketId: m.id } },
      });
    }
    res.json({
      market: {
        ...m,
        probabilities: probabilities({ yesShares: m.yesShares, noShares: m.noShares }),
      },
      ticks,
      insights,
      position,
    });
  })
);

const createSchema = z.object({
  title: z.string().min(8).max(200),
  description: z.string().min(10).max(4000),
  resolutionCriteria: z.string().min(10).max(2000),
  resolutionSource: z.string().max(500).optional(),
  resolutionKeywords: z.array(z.string().min(1).max(60)).max(20).default([]),
  tags: z.array(z.string().min(1).max(40)).max(10).default([]),
  categorySlug: z.string().min(1).max(64),
  expiresAt: z.string().datetime(),
});

router.post(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const cat = await prisma.category.findUnique({ where: { slug: data.categorySlug } });
    if (!cat) throw BadRequest("Unknown category");
    const expiresAt = new Date(data.expiresAt);
    if (expiresAt.getTime() < Date.now() + 60_000) {
      throw BadRequest("Expiry must be in the future");
    }

    let aiConfidence: number | null = null;
    try {
      const hint = await probabilityHint({ title: data.title, description: data.description });
      if (hint) aiConfidence = hint.probability;
    } catch {
      /* ignore */
    }

    const market = await prisma.market.create({
      data: {
        title: data.title,
        description: data.description,
        resolutionCriteria: data.resolutionCriteria,
        resolutionSource: data.resolutionSource,
        resolutionKeywords: data.resolutionKeywords,
        tags: data.tags,
        categoryId: cat.id,
        expiresAt,
        createdById: req.user!.sub,
        aiConfidence,
        status: "PENDING",
      },
    });

    // fire-and-forget AI summary into AiInsight
    summarizeMarket({ title: data.title, description: data.description })
      .then((summary) => {
        if (!summary) return;
        return prisma.aiInsight.create({
          data: {
            marketId: market.id,
            kind: "summary",
            summary: summary.summary,
            confidence: summary.confidence,
            data: { keywords: summary.keywords },
          },
        });
      })
      .catch(() => undefined);

    res.status(201).json({ market });
  })
);

const commentsListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

router.get(
  "/:id/comments",
  authOptional,
  asyncHandler(async (req, res) => {
    const q = commentsListSchema.parse(req.query);
    const items = await prisma.comment.findMany({
      where: { marketId: req.params.id, parentId: null },
      orderBy: { createdAt: "desc" },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      include: {
        user: { select: { id: true, username: true, avatarUrl: true } },
        replies: {
          include: { user: { select: { id: true, username: true, avatarUrl: true } } },
          orderBy: { createdAt: "asc" },
          take: 20,
        },
      },
    });
    res.json({ items });
  })
);

const commentSchema = z.object({
  body: z.string().min(1).max(2000),
  parentId: z.string().optional().nullable(),
});

router.post(
  "/:id/comments",
  authRequired,
  asyncHandler(async (req, res) => {
    const data = commentSchema.parse(req.body);
    const m = await prisma.market.findUnique({ where: { id: req.params.id } });
    if (!m) throw NotFound("Market not found");
    if (data.parentId) {
      const parent = await prisma.comment.findUnique({ where: { id: data.parentId } });
      if (!parent || parent.marketId !== m.id) throw BadRequest("Invalid parent comment");
    }
    const comment = await prisma.comment.create({
      data: {
        marketId: m.id,
        userId: req.user!.sub,
        body: data.body.trim(),
        parentId: data.parentId ?? null,
      },
      include: { user: { select: { id: true, username: true, avatarUrl: true } } },
    });
    res.status(201).json({ comment });
  })
);

const reactionSchema = z.object({
  kind: z.enum(["like", "fire", "insight", "down"]),
});
router.post(
  "/:id/comments/:commentId/react",
  authRequired,
  asyncHandler(async (req, res) => {
    const { kind } = reactionSchema.parse(req.body);
    const c = await prisma.comment.findUnique({ where: { id: req.params.commentId } });
    if (!c || c.marketId !== req.params.id) throw NotFound("Comment not found");

    const existing = await prisma.reaction.findUnique({
      where: { userId_commentId_kind: { userId: req.user!.sub, commentId: c.id, kind } },
    });
    if (existing) {
      await prisma.reaction.delete({ where: { id: existing.id } });
      res.json({ ok: true, removed: true });
      return;
    }
    await prisma.reaction.create({
      data: { userId: req.user!.sub, commentId: c.id, kind },
    });
    res.json({ ok: true, removed: false });
  })
);

router.delete(
  "/:id/comments/:commentId",
  authRequired,
  asyncHandler(async (req, res) => {
    const c = await prisma.comment.findUnique({ where: { id: req.params.commentId } });
    if (!c) throw NotFound();
    if (c.userId !== req.user!.sub && req.user!.role !== "ADMIN" && req.user!.role !== "MOD") {
      throw Forbidden();
    }
    await prisma.comment.delete({ where: { id: c.id } });
    res.json({ ok: true });
  })
);

export default router;
