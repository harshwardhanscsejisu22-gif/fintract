export type Role = "USER" | "MOD" | "ADMIN";

export interface User {
  id: string;
  email: string;
  username: string;
  avatarUrl?: string | null;
  role: Role;
  forecastPoints: number;
  reputation: number;
  emailVerified?: boolean;
  bio?: string | null;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  emoji?: string | null;
  color?: string | null;
}

export type MarketStatus = "PENDING" | "ACTIVE" | "CLOSED" | "RESOLVED" | "REJECTED";
export type Outcome = "YES" | "NO" | "INVALID";
export type Side = "YES" | "NO";
export type Action = "BUY" | "SELL";

export interface Market {
  id: string;
  title: string;
  description: string;
  resolutionCriteria: string;
  resolutionSource?: string | null;
  resolutionKeywords: string[];
  tags: string[];
  category: Category;
  categoryId: string;
  status: MarketStatus;
  outcome?: Outcome | null;
  expiresAt: string;
  resolvedAt?: string | null;
  createdById: string;
  createdBy?: { id: string; username: string; avatarUrl?: string | null };
  yesShares: number;
  noShares: number;
  liquidity: number;
  volume: number;
  aiConfidence?: number | null;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  probabilities: { yes: number; no: number };
  _count?: { trades: number; comments: number };
}

export interface Trade {
  id: string;
  userId: string;
  marketId: string;
  side: Side;
  action: Action;
  shares: number;
  cost: number;
  priceBefore: number;
  priceAfter: number;
  realizedPnL: number;
  createdAt: string;
  user?: { id: string; username: string; avatarUrl?: string | null };
  market?: { id: string; title: string };
}

export interface Position {
  id: string;
  userId: string;
  marketId: string;
  yesShares: number;
  noShares: number;
  costBasisYes: number;
  costBasisNo: number;
  realizedPnL: number;
  createdAt: string;
  updatedAt: string;
  market: Market;
  markValue?: number;
  unrealizedPnL?: number;
  probabilities?: { yes: number; no: number };
}

export interface Comment {
  id: string;
  userId: string;
  marketId: string;
  body: string;
  parentId?: string | null;
  flagged: boolean;
  createdAt: string;
  user: { id: string; username: string; avatarUrl?: string | null };
  replies?: Comment[];
}

export interface PriceTick {
  id: string;
  marketId: string;
  yesPrice: number;
  noPrice: number;
  volume: number;
  createdAt: string;
}

export interface AiInsight {
  id: string;
  marketId?: string | null;
  kind: string;
  summary: string;
  confidence: number;
  data?: unknown;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  meta?: unknown;
  createdAt: string;
}

export interface QuoteResult {
  shares: number;
  cost: number;
  priceBefore: number;
  priceAfter: number;
  newPool: { yesShares: number; noShares: number };
  probabilities: { yes: number; no: number };
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  avatarUrl?: string | null;
  reputation: number;
  forecastPoints: number;
  winRate: number;
  resolvedTrades: number;
}
