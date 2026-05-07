import { Router } from "express";
import { prisma } from "../lib/db";
import { asyncHandler } from "../lib/asyncHandler";

const router = Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      where: { banned: false },
      orderBy: [{ reputation: "desc" }, { forecastPoints: "desc" }],
      take: 100,
      select: {
        id: true,
        username: true,
        avatarUrl: true,
        reputation: true,
        forecastPoints: true,
      },
    });

    // Compute per-user resolved win rate (cheap MVP — single aggregate)
    const resolved = await prisma.trade.findMany({
      where: { market: { status: "RESOLVED" } },
      select: { userId: true, side: true, market: { select: { outcome: true } } },
    });
    const stats = new Map<string, { wins: number; total: number }>();
    for (const t of resolved) {
      if (!t.market.outcome || t.market.outcome === "INVALID") continue;
      const cur = stats.get(t.userId) ?? { wins: 0, total: 0 };
      cur.total++;
      if (t.market.outcome === t.side) cur.wins++;
      stats.set(t.userId, cur);
    }

    res.json({
      items: users.map((u, idx) => {
        const s = stats.get(u.id) ?? { wins: 0, total: 0 };
        return {
          rank: idx + 1,
          ...u,
          winRate: s.total > 0 ? s.wins / s.total : 0,
          resolvedTrades: s.total,
        };
      }),
    });
  })
);

export default router;
