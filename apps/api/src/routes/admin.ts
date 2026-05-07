import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db";
import { BadRequest, NotFound } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { authRequired, requireRole } from "../middleware/auth";
import { resolveMarket } from "../services/resolution";

const router = Router();

router.use(authRequired, requireRole("ADMIN", "MOD"));

router.get(
  "/markets/pending",
  asyncHandler(async (_req, res) => {
    const items = await prisma.market.findMany({
      where: { status: "PENDING" },
      include: { category: true, createdBy: { select: { username: true } } },
      orderBy: { createdAt: "asc" },
    });
    res.json({ items });
  })
);

router.post(
  "/markets/:id/approve",
  asyncHandler(async (req, res) => {
    const m = await prisma.market.findUnique({ where: { id: req.params.id } });
    if (!m) throw NotFound();
    if (m.status !== "PENDING") throw BadRequest("Not pending");
    await prisma.market.update({ where: { id: m.id }, data: { status: "ACTIVE" } });
    await prisma.notification.create({
      data: {
        userId: m.createdById,
        type: "MARKET_APPROVED",
        title: "Market approved",
        body: `Your market “${m.title}” is now live.`,
      },
    });
    await prisma.adminLog.create({
      data: { adminId: req.user!.sub, action: "approve_market", target: m.id },
    });
    res.json({ ok: true });
  })
);

router.post(
  "/markets/:id/reject",
  asyncHandler(async (req, res) => {
    const reason = z.object({ reason: z.string().max(500).optional() }).parse(req.body).reason;
    const m = await prisma.market.findUnique({ where: { id: req.params.id } });
    if (!m) throw NotFound();
    await prisma.market.update({ where: { id: m.id }, data: { status: "REJECTED" } });
    await prisma.notification.create({
      data: {
        userId: m.createdById,
        type: "MARKET_REJECTED",
        title: "Market rejected",
        body: `Your market “${m.title}” was rejected${reason ? `: ${reason}` : ""}.`,
      },
    });
    await prisma.adminLog.create({
      data: { adminId: req.user!.sub, action: "reject_market", target: m.id, meta: { reason } },
    });
    res.json({ ok: true });
  })
);

router.post(
  "/markets/:id/feature",
  asyncHandler(async (req, res) => {
    const featured = z.object({ featured: z.boolean() }).parse(req.body).featured;
    await prisma.market.update({ where: { id: req.params.id }, data: { featured } });
    await prisma.adminLog.create({
      data: {
        adminId: req.user!.sub,
        action: "feature_market",
        target: req.params.id,
        meta: { featured },
      },
    });
    res.json({ ok: true });
  })
);

const resolveSchema = z.object({ outcome: z.enum(["YES", "NO", "INVALID"]) });
router.post(
  "/markets/:id/resolve",
  asyncHandler(async (req, res) => {
    const { outcome } = resolveSchema.parse(req.body);
    const result = await resolveMarket(req.params.id, outcome, req.user!.sub);
    res.json(result);
  })
);

router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const q = (req.query.q as string | undefined)?.trim();
    const users = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { email: { contains: q, mode: "insensitive" } },
              { username: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        banned: true,
        forecastPoints: true,
        reputation: true,
        createdAt: true,
      },
    });
    res.json({ users });
  })
);

router.post(
  "/users/:id/ban",
  asyncHandler(async (req, res) => {
    const banned = z.object({ banned: z.boolean() }).parse(req.body).banned;
    await prisma.user.update({ where: { id: req.params.id }, data: { banned } });
    await prisma.adminLog.create({
      data: { adminId: req.user!.sub, action: banned ? "ban_user" : "unban_user", target: req.params.id },
    });
    res.json({ ok: true });
  })
);

router.get(
  "/analytics",
  asyncHandler(async (_req, res) => {
    const [users, markets, trades, comments] = await Promise.all([
      prisma.user.count(),
      prisma.market.count(),
      prisma.trade.count(),
      prisma.comment.count(),
    ]);
    const byStatus = await prisma.market.groupBy({ by: ["status"], _count: true });
    const byCategory = await prisma.market.groupBy({
      by: ["categoryId"],
      _count: true,
    });
    const cats = await prisma.category.findMany();
    const catMap = new Map(cats.map((c) => [c.id, c]));
    const recentLogs = await prisma.adminLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { admin: { select: { username: true } } },
    });
    res.json({
      counts: { users, markets, trades, comments },
      byStatus,
      byCategory: byCategory.map((b) => ({ ...b, category: catMap.get(b.categoryId) })),
      recentLogs,
    });
  })
);

export default router;
