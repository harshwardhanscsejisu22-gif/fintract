import { Router } from "express";
import { prisma } from "../lib/db";
import { asyncHandler } from "../lib/asyncHandler";
import { authRequired } from "../middleware/auth";
import { probabilities } from "../services/amm";

const router = Router();

router.get(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const userId = req.user!.sub;
    const [user, positions, recentTrades] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          forecastPoints: true,
          reputation: true,
          avatarUrl: true,
          role: true,
        },
      }),
      prisma.position.findMany({
        where: { userId },
        include: { market: { include: { category: true } } },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.trade.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { market: { select: { id: true, title: true } } },
      }),
    ]);

    const active = positions.filter(
      (p) =>
        (p.yesShares > 0.0001 || p.noShares > 0.0001) &&
        p.market.status === "ACTIVE"
    );

    const enriched = positions.map((p) => {
      const pr = probabilities({ yesShares: p.market.yesShares, noShares: p.market.noShares });
      const markValue = p.yesShares * pr.yes + p.noShares * pr.no;
      const cost = p.costBasisYes + p.costBasisNo;
      const unrealizedPnL = markValue - cost;
      return {
        ...p,
        markValue,
        unrealizedPnL,
        probabilities: pr,
      };
    });

    const realized = recentTrades.reduce((s, t) => s + (t.realizedPnL ?? 0), 0);
    const totalUnrealized = enriched.reduce((s, p) => s + p.unrealizedPnL, 0);

    // Win rate using resolved trades on this user
    const resolved = await prisma.trade.findMany({
      where: { userId, market: { status: "RESOLVED" } },
      select: { side: true, market: { select: { outcome: true } } },
    });
    let wins = 0;
    let total = 0;
    for (const t of resolved) {
      if (!t.market.outcome || t.market.outcome === "INVALID") continue;
      total++;
      if (t.market.outcome === t.side) wins++;
    }
    const winRate = total > 0 ? wins / total : 0;

    res.json({
      user,
      positions: enriched,
      activeCount: active.length,
      realizedPnL: realized,
      unrealizedPnL: totalUnrealized,
      winRate,
      recentTrades,
    });
  })
);

export default router;
