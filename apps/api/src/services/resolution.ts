import { prisma } from "../lib/db";
import { logger } from "../lib/logger";
import { emitLeaderboard, emitNotification } from "../sockets";

export type ResolutionOutcome = "YES" | "NO" | "INVALID";

/**
 * Resolve a market and settle all positions.
 *
 *  YES: each YES share pays 1 FP; NO shares pay 0.
 *  NO:  each NO share pays 1 FP; YES shares pay 0.
 *  INVALID: refund cost basis of both sides (best-effort).
 *
 *  Reputation is adjusted using log-loss style score.
 */
export async function resolveMarket(
  marketId: string,
  outcome: ResolutionOutcome,
  adminId?: string
): Promise<{ ok: true; settled: number }> {
  const market = await prisma.market.findUnique({ where: { id: marketId } });
  if (!market) throw new Error("Market not found");
  if (market.status === "RESOLVED") return { ok: true, settled: 0 };

  const positions = await prisma.position.findMany({ where: { marketId } });

  let settled = 0;
  await prisma.$transaction(async (tx) => {
    for (const p of positions) {
      let payout = 0;
      let realized = 0;
      if (outcome === "YES") {
        payout = p.yesShares;
        realized = payout - p.costBasisYes - p.costBasisNo;
      } else if (outcome === "NO") {
        payout = p.noShares;
        realized = payout - p.costBasisYes - p.costBasisNo;
      } else {
        payout = p.costBasisYes + p.costBasisNo;
        realized = 0;
      }
      if (payout > 0) {
        await tx.user.update({
          where: { id: p.userId },
          data: { forecastPoints: { increment: payout } },
        });
      }
      // reputation update: simple +/- by realized PnL scaled
      const repDelta = Math.max(-200, Math.min(200, realized * 0.05));
      if (repDelta !== 0) {
        await tx.user.update({
          where: { id: p.userId },
          data: { reputation: { increment: repDelta } },
        });
      }
      await tx.position.update({
        where: { id: p.id },
        data: { realizedPnL: { increment: realized } },
      });
      await tx.notification.create({
        data: {
          userId: p.userId,
          type: "MARKET_RESOLVED",
          title: `Market resolved: ${outcome}`,
          body: `“${market.title}” resolved ${outcome}. Payout: ${payout.toFixed(2)} FP.`,
          meta: { marketId: market.id, outcome, payout },
        },
      });
      settled++;
    }
    await tx.market.update({
      where: { id: market.id },
      data: { status: "RESOLVED", outcome, resolvedAt: new Date() },
    });
    if (adminId) {
      await tx.adminLog.create({
        data: { adminId, action: "resolve_market", target: market.id, meta: { outcome } },
      });
    }
  });

  emitLeaderboard({ at: new Date().toISOString() });
  for (const p of positions) emitNotification(p.userId, { marketId: market.id, outcome });

  logger.info({ marketId, outcome, settled }, "Market resolved");
  return { ok: true, settled };
}
