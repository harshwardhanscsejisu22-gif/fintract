import { Router } from "express";
import { prisma } from "../lib/db";
import { asyncHandler } from "../lib/asyncHandler";

const router = Router();

router.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const [users, activeMarkets, resolved, tradesToday] = await Promise.all([
      prisma.user.count(),
      prisma.market.count({ where: { status: "ACTIVE" } }),
      prisma.market.count({ where: { status: "RESOLVED" } }),
      prisma.trade.count({
        where: { createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
      }),
    ]);
    const volume = await prisma.market.aggregate({ _sum: { volume: true } });
    res.json({
      users,
      activeMarkets,
      resolved,
      tradesToday,
      totalVolume: volume._sum.volume ?? 0,
    });
  })
);

router.get(
  "/heatmap",
  asyncHandler(async (_req, res) => {
    const cats = await prisma.category.findMany();
    const counts = await prisma.market.groupBy({
      by: ["categoryId"],
      _count: { _all: true },
      _sum: { volume: true },
    });
    const map = new Map(counts.map((c) => [c.categoryId, c]));
    res.json({
      cells: cats.map((c) => {
        const entry = map.get(c.id);
        return {
          slug: c.slug,
          name: c.name,
          emoji: c.emoji,
          color: c.color,
          markets: entry?._count._all ?? 0,
          volume: entry?._sum.volume ?? 0,
        };
      }),
    });
  })
);

router.get(
  "/trends",
  asyncHandler(async (_req, res) => {
    // 14-day rolling volume per day
    const since = new Date(Date.now() - 14 * 24 * 3600 * 1000);
    const trades = await prisma.trade.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, cost: true },
    });
    const buckets = new Map<string, { trades: number; volume: number }>();
    for (let i = 0; i < 14; i++) {
      const d = new Date(since.getTime() + i * 24 * 3600 * 1000);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, { trades: 0, volume: 0 });
    }
    for (const t of trades) {
      const key = t.createdAt.toISOString().slice(0, 10);
      const cur = buckets.get(key);
      if (cur) {
        cur.trades++;
        cur.volume += Math.abs(t.cost);
      }
    }
    res.json({
      series: [...buckets.entries()].map(([day, v]) => ({ day, ...v })),
    });
  })
);

export default router;
