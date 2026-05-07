"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Hash, Sparkles, Users2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProbabilityBar } from "@/components/markets/ProbabilityBar";
import { PriceChart } from "@/components/markets/PriceChart";
import { AmmTrader } from "@/components/markets/AmmTrader";
import { AiInsightCard } from "@/components/markets/AiInsightCard";
import { TradeFeed } from "@/components/markets/TradeFeed";
import { CommentsThread } from "@/components/markets/CommentsThread";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import type { AiInsight, Market, Position, PriceTick } from "@/lib/types";
import { formatFp, formatRelative } from "@/lib/utils";

interface DetailResponse {
  market: Market;
  ticks: PriceTick[];
  insights: AiInsight[];
  position: Position | null;
}

export default function MarketDetailPage() {
  const id = useParams<{ id: string }>().id;
  const [data, setData] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!id) return;
    api<DetailResponse>(`/api/markets/${id}`)
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
    if (!id) return;
    const s = getSocket();
    s.emit("market:subscribe", id);
    const onUpdate = (payload: {
      yesShares: number;
      noShares: number;
      probabilities: { yes: number; no: number };
    }) => {
      setData((cur) =>
        cur
          ? {
              ...cur,
              market: {
                ...cur.market,
                yesShares: payload.yesShares,
                noShares: payload.noShares,
                probabilities: payload.probabilities,
              },
            }
          : cur
      );
    };
    s.on("market:update", onUpdate);
    return () => {
      s.emit("market:unsubscribe", id);
      s.off("market:update", onUpdate);
    };
  }, [id, load]);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="md:col-span-2 h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  const m = data.market;

  return (
    <div className="space-y-6">
      <Link
        href="/markets"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to markets
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" style={{ color: m.category.color ?? undefined }}>
          {m.category.emoji} {m.category.name}
        </Badge>
        {m.featured && <Badge variant="default">Featured</Badge>}
        {m.status !== "ACTIVE" && <Badge variant="secondary">{m.status}</Badge>}
        {m.outcome && <Badge variant={m.outcome === "YES" ? "yes" : "no"}>Resolved {m.outcome}</Badge>}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          <Card>
            <CardHeader>
              <h1 className="text-2xl font-semibold leading-snug tracking-tight md:text-3xl">
                {m.title}
              </h1>
              <p className="text-sm text-muted-foreground">{m.description}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ProbabilityBar yes={m.probabilities.yes} no={m.probabilities.no} size="lg" />
              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> ends {formatRelative(m.expiresAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> volume {formatFp(m.volume)} FP
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users2 className="h-3 w-3" /> {m._count?.trades ?? 0} trades
                </span>
                {m.tags.slice(0, 5).map((t) => (
                  <span key={t} className="inline-flex items-center gap-1">
                    <Hash className="h-3 w-3" /> {t}
                  </span>
                ))}
              </div>
              <div className="rounded-lg border border-white/5 bg-secondary/30 p-3 text-sm">
                <p className="font-medium">Resolution criteria</p>
                <p className="mt-1 text-muted-foreground">{m.resolutionCriteria}</p>
                {m.resolutionSource && (
                  <p className="mt-1 text-xs">
                    Source:{" "}
                    <a
                      href={m.resolutionSource}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-primary hover:underline"
                    >
                      {m.resolutionSource}
                    </a>
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Probability over time</CardTitle>
            </CardHeader>
            <CardContent>
              {data.ticks.length > 0 ? (
                <PriceChart ticks={data.ticks} />
              ) : (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No trades yet — be the first to set a price.
                </p>
              )}
            </CardContent>
          </Card>

          <CommentsThread marketId={m.id} />
        </div>

        <div className="space-y-6">
          {m.status === "ACTIVE" ? (
            <AmmTrader market={m} position={data.position} onTradeComplete={() => load()} />
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                This market is {m.status.toLowerCase()}. Trading is disabled.
              </CardContent>
            </Card>
          )}
          <AiInsightCard
            marketId={m.id}
            initial={data.insights}
            title={m.title}
            description={m.description}
            aiConfidence={m.aiConfidence}
          />
          <TradeFeed marketId={m.id} />
        </div>
      </div>
    </div>
  );
}
