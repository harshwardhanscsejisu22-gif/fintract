import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/db";
import { BadRequest, NotFound } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { authOptional, authRequired } from "../middleware/auth";
import { tradeLimiter } from "../middleware/rateLimit";
import { buy, probabilities, quoteBuy, quoteSell, sell } from "../services/amm";
import { emitMarketUpdate, emitTrade } from "../sockets";

const router = Router({ mergeParams: true });

const quoteSchema = z.object({
  side: z.enum(["YES", "NO"]),
  action: z.enum(["BUY", "SELL"]),
  fpAmount: z.number().positive().optional(),
  shares: z.number().positive().optional(),
});

router.post(
  "/quote",
  authOptional,
  asyncHandler(async (req, res) => {
    const m = await prisma.market.findUnique({ where: { id: req.params.id } });
    if (!m) throw NotFound("Market not found");
    if (m.status !== "ACTIVE") throw BadRequest("Market not active");
    const data = quoteSchema.parse(req.body);
    const pool = { yesShares: m.yesShares, noShares: m.noShares };
    if (data.action === "BUY") {
      if (!data.fpAmount) throw BadRequest("fpAmount required for BUY quote");
      const result = quoteBuy(data.side, data.fpAmount, pool);
      res.json({ ...result, probabilities: probabilities(result.newPool) });
      return;
    }
    if (!data.shares) throw BadRequest("shares required for SELL quote");
    const result = quoteSell(data.side, data.shares, pool);
    res.json({ ...result, probabilities: probabilities(result.newPool) });
  })
);

const tradeSchema = z.object({
  side: z.enum(["YES", "NO"]),
  action: z.enum(["BUY", "SELL"]),
  fpAmount: z.number().positive().max(1_000_000).optional(),
  shares: z.number().positive().max(10_000_000).optional(),
  // optional client-provided slippage guard (max acceptable price)
  maxPrice: z.number().min(0).max(1).optional(),
  minPrice: z.number().min(0).max(1).optional(),
});

router.post(
  "/",
  authRequired,
  tradeLimiter,
  asyncHandler(async (req, res) => {
    const data = tradeSchema.parse(req.body);
    const marketId = req.params.id;

    const trade = await prisma.$transaction(async (tx) => {
      const m = await tx.market.findUnique({ where: { id: marketId } });
      if (!m) throw NotFound("Market not found");
      if (m.status !== "ACTIVE") throw BadRequest("Market not active");
      if (m.expiresAt.getTime() <= Date.now()) throw BadRequest("Market expired");

      const user = await tx.user.findUnique({ where: { id: req.user!.sub } });
      if (!user) throw NotFound("User not found");

      const pool = { yesShares: m.yesShares, noShares: m.noShares };
      let position = await tx.position.findUnique({
        where: { userId_marketId: { userId: user.id, marketId } },
      });
      if (!position) {
        position = await tx.position.create({
          data: { userId: user.id, marketId },
        });
      }

      if (data.action === "BUY") {
        if (!data.fpAmount) throw BadRequest("fpAmount required for BUY");
        if (user.forecastPoints < data.fpAmount) {
          throw BadRequest("Insufficient forecast points");
        }
        const result = buy(data.side, data.fpAmount, pool);
        if (data.maxPrice !== undefined && result.priceAfter > data.maxPrice) {
          throw BadRequest("Slippage: priceAfter > maxPrice");
        }

        const newYes = data.side === "YES" ? position.yesShares + result.shares : position.yesShares;
        const newNo = data.side === "NO" ? position.noShares + result.shares : position.noShares;
        const newCostYes =
          data.side === "YES" ? position.costBasisYes + result.cost : position.costBasisYes;
        const newCostNo =
          data.side === "NO" ? position.costBasisNo + result.cost : position.costBasisNo;

        const t = await tx.trade.create({
          data: {
            userId: user.id,
            marketId: m.id,
            side: data.side,
            action: "BUY",
            shares: result.shares,
            cost: result.cost,
            priceBefore: result.priceBefore,
            priceAfter: result.priceAfter,
          },
        });

        await tx.user.update({
          where: { id: user.id },
          data: { forecastPoints: { decrement: result.cost } },
        });
        await tx.market.update({
          where: { id: m.id },
          data: {
            yesShares: result.newPool.yesShares,
            noShares: result.newPool.noShares,
            volume: { increment: result.cost },
          },
        });
        await tx.position.update({
          where: { id: position.id },
          data: {
            yesShares: newYes,
            noShares: newNo,
            costBasisYes: newCostYes,
            costBasisNo: newCostNo,
          },
        });
        await tx.priceTick.create({
          data: {
            marketId: m.id,
            yesPrice: probabilities(result.newPool).yes,
            noPrice: probabilities(result.newPool).no,
            volume: result.cost,
          },
        });
        return { trade: t, pool: result.newPool, result };
      }

      // SELL
      if (!data.shares) throw BadRequest("shares required for SELL");
      const haveShares = data.side === "YES" ? position.yesShares : position.noShares;
      if (haveShares < data.shares) throw BadRequest("Not enough shares");

      const result = sell(data.side, data.shares, pool);
      if (data.minPrice !== undefined && result.priceAfter < data.minPrice) {
        throw BadRequest("Slippage: priceAfter < minPrice");
      }

      // Realized PnL: proceeds - (avgCost * sharesSold)
      const totalShares = data.side === "YES" ? position.yesShares : position.noShares;
      const totalCost = data.side === "YES" ? position.costBasisYes : position.costBasisNo;
      const avgCost = totalShares > 0 ? totalCost / totalShares : 0;
      const realized = result.proceeds - avgCost * data.shares;
      const remainingShares = totalShares - data.shares;
      const remainingCost = totalShares > 0 ? totalCost * (remainingShares / totalShares) : 0;

      const t = await tx.trade.create({
        data: {
          userId: user.id,
          marketId: m.id,
          side: data.side,
          action: "SELL",
          shares: data.shares,
          cost: -result.proceeds,
          priceBefore: result.priceBefore,
          priceAfter: result.priceAfter,
          realizedPnL: realized,
        },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { forecastPoints: { increment: result.proceeds } },
      });
      await tx.market.update({
        where: { id: m.id },
        data: {
          yesShares: result.newPool.yesShares,
          noShares: result.newPool.noShares,
          volume: { increment: result.proceeds },
        },
      });
      await tx.position.update({
        where: { id: position.id },
        data:
          data.side === "YES"
            ? { yesShares: remainingShares, costBasisYes: remainingCost, realizedPnL: { increment: realized } }
            : { noShares: remainingShares, costBasisNo: remainingCost, realizedPnL: { increment: realized } },
      });
      await tx.priceTick.create({
        data: {
          marketId: m.id,
          yesPrice: probabilities(result.newPool).yes,
          noPrice: probabilities(result.newPool).no,
          volume: result.proceeds,
        },
      });
      return { trade: t, pool: result.newPool, result };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    emitMarketUpdate(marketId, {
      yesShares: trade.pool.yesShares,
      noShares: trade.pool.noShares,
      probabilities: probabilities(trade.pool),
    });
    emitTrade(marketId, {
      id: trade.trade.id,
      side: trade.trade.side,
      action: trade.trade.action,
      shares: trade.trade.shares,
      cost: trade.trade.cost,
      createdAt: trade.trade.createdAt,
      userId: trade.trade.userId,
    });

    res.status(201).json({
      trade: trade.trade,
      probabilities: probabilities(trade.pool),
    });
  })
);

router.get(
  "/",
  authOptional,
  asyncHandler(async (req, res) => {
    const items = await prisma.trade.findMany({
      where: { marketId: req.params.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { user: { select: { id: true, username: true, avatarUrl: true } } },
    });
    res.json({ items });
  })
);

export default router;
