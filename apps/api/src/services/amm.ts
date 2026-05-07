/**
 * Constant Product Market Maker for binary outcome markets.
 *
 *  Pool reserves r_y (YES outcome tokens) and r_n (NO outcome tokens).
 *  k = r_y * r_n  is preserved on swap; mint/burn of "complete sets"
 *  (1 FP <-> 1 YES + 1 NO) lets users enter/exit via FP.
 *
 *  Price (probability):
 *      p_yes = r_n / (r_y + r_n),   p_no = r_y / (r_y + r_n)
 *
 *  Buy YES with F forecast points:
 *      Mint: F YES + F NO are minted from F FP.
 *      Swap: user's F NO -> X YES via cpmm.
 *          X = r_y * F / (r_n + F)
 *      User receives F + X YES.
 *      Pool becomes: r_y' = r_y * r_n / (r_n + F),  r_n' = r_n + F
 *
 *  Buy NO is symmetric with r_y <-> r_n.
 *
 *  Sell d YES for FP:
 *      Solve F^2 - F*(r_y + r_n + d) + d*r_n = 0  (smaller root).
 *      Pool becomes: r_y' = r_y + d - F,  r_n' = r_n - F
 */

export interface PoolState {
  yesShares: number;
  noShares: number;
}

export interface BuyResult {
  shares: number;
  cost: number;
  priceBefore: number;
  priceAfter: number;
  newPool: PoolState;
}

export interface SellResult {
  shares: number;
  proceeds: number;
  priceBefore: number;
  priceAfter: number;
  newPool: PoolState;
}

export type Side = "YES" | "NO";

const EPS = 1e-9;

export function priceOf(side: Side, pool: PoolState): number {
  const total = pool.yesShares + pool.noShares;
  if (total <= 0) return 0.5;
  return side === "YES" ? pool.noShares / total : pool.yesShares / total;
}

export function probabilities(pool: PoolState): { yes: number; no: number } {
  const total = pool.yesShares + pool.noShares;
  if (total <= 0) return { yes: 0.5, no: 0.5 };
  return { yes: pool.noShares / total, no: pool.yesShares / total };
}

export function buy(side: Side, fpAmount: number, pool: PoolState): BuyResult {
  if (!(fpAmount > 0)) throw new Error("fpAmount must be positive");
  if (!(pool.yesShares > 0 && pool.noShares > 0)) throw new Error("invalid pool");

  const F = fpAmount;
  const before = priceOf(side, pool);

  let newPool: PoolState;
  let shares: number;

  if (side === "YES") {
    // swap F NO -> X YES on (yesShares, noShares + F)? No: pool reserves get F YES + F NO from mint.
    // After mint: r_y' = r_y + F, r_n' = r_n + F. Then user adds F NO and removes X YES preserving k:
    // (r_y + F - X) * (r_n + F + F) = (r_y + F)(r_n + F)
    // Equivalent simplification per docstring: X = r_y * F / (r_n + F)
    const X = (pool.yesShares * F) / (pool.noShares + F);
    shares = F + X;
    newPool = {
      yesShares: (pool.yesShares * pool.noShares) / (pool.noShares + F),
      noShares: pool.noShares + F,
    };
  } else {
    const X = (pool.noShares * F) / (pool.yesShares + F);
    shares = F + X;
    newPool = {
      yesShares: pool.yesShares + F,
      noShares: (pool.yesShares * pool.noShares) / (pool.yesShares + F),
    };
  }

  const after = priceOf(side, newPool);
  return { shares, cost: F, priceBefore: before, priceAfter: after, newPool };
}

export function sell(side: Side, shares: number, pool: PoolState): SellResult {
  if (!(shares > 0)) throw new Error("shares must be positive");
  const d = shares;
  const before = priceOf(side, pool);

  // Solve F^2 - F*(r_y + r_n + d) + d*r_target = 0 — take smaller root.
  // For selling YES, we redeem against r_n (the opposing reserve).
  const r_y = pool.yesShares;
  const r_n = pool.noShares;
  const r_self = side === "YES" ? r_y : r_n;
  const r_opp = side === "YES" ? r_n : r_y;
  const sum = r_self + r_opp + d;
  const disc = sum * sum - 4 * d * r_opp;
  if (disc < 0) throw new Error("AMM math error");
  const F = (sum - Math.sqrt(disc)) / 2;
  if (F <= EPS) throw new Error("invalid sell amount");

  let newPool: PoolState;
  if (side === "YES") {
    newPool = { yesShares: r_y + d - F, noShares: r_n - F };
  } else {
    newPool = { yesShares: r_y - F, noShares: r_n + d - F };
  }
  if (newPool.yesShares <= 0 || newPool.noShares <= 0) {
    throw new Error("sell would deplete pool — reduce size");
  }

  const after = priceOf(side, newPool);
  return { shares: d, proceeds: F, priceBefore: before, priceAfter: after, newPool };
}

/** Quote-only: returns expected shares for a buy without mutating pool. */
export function quoteBuy(side: Side, fpAmount: number, pool: PoolState): BuyResult {
  return buy(side, fpAmount, pool);
}

/** Quote-only: returns expected proceeds for a sell. */
export function quoteSell(side: Side, shares: number, pool: PoolState): SellResult {
  return sell(side, shares, pool);
}
