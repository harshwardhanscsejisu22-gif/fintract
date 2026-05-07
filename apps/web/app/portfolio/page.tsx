"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProbabilityBar } from "@/components/markets/ProbabilityBar";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { cn, formatFp, formatPct, formatRelative } from "@/lib/utils";
import type { Position, Trade } from "@/lib/types";

interface PortfolioResponse {
  user: {
    id: string;
    username: string;
    forecastPoints: number;
    reputation: number;
  };
  positions: (Position & {
    markValue: number;
    unrealizedPnL: number;
    probabilities: { yes: number; no: number };
  })[];
  activeCount: number;
  realizedPnL: number;
  unrealizedPnL: number;
  winRate: number;
  recentTrades: Trade[];
}

export default function PortfolioPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<PortfolioResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login?next=/portfolio");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    api<PortfolioResponse>("/api/portfolio", { auth: "always" })
      .then(setData)
      .finally(() => setLoading(false));
  }, [user]);

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-48 md:col-span-2" />
          <Skeleton className="h-48" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Portfolio</h1>
        <p className="text-sm text-muted-foreground">
          Open positions, realized PnL, and recent trades. All values in virtual Forecast Points.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Stat label="Forecast Points" value={`${formatFp(data.user.forecastPoints)} FP`} />
        <Stat
          label="Unrealized PnL"
          value={`${data.unrealizedPnL >= 0 ? "+" : ""}${formatFp(data.unrealizedPnL)} FP`}
          tone={data.unrealizedPnL >= 0 ? "up" : "down"}
        />
        <Stat
          label="Realized PnL"
          value={`${data.realizedPnL >= 0 ? "+" : ""}${formatFp(data.realizedPnL)} FP`}
          tone={data.realizedPnL >= 0 ? "up" : "down"}
        />
        <Stat label="Win rate" value={data.winRate > 0 ? formatPct(data.winRate) : "—"} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Open positions ({data.activeCount})</CardTitle>
        </CardHeader>
        <CardContent>
          {data.positions.filter((p) => p.yesShares + p.noShares > 0.01).length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No open positions yet. Visit the{" "}
              <Link href="/markets" className="text-primary hover:underline">
                markets
              </Link>{" "}
              to start forecasting.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Market</th>
                    <th className="px-3 py-2 font-medium text-right">YES</th>
                    <th className="px-3 py-2 font-medium text-right">NO</th>
                    <th className="px-3 py-2 font-medium">Probability</th>
                    <th className="px-3 py-2 font-medium text-right">Mark value</th>
                    <th className="px-3 py-2 font-medium text-right">Unrealized</th>
                  </tr>
                </thead>
                <tbody>
                  {data.positions
                    .filter((p) => p.yesShares + p.noShares > 0.01)
                    .map((p) => (
                      <tr key={p.id} className="border-t border-white/5 hover:bg-white/5">
                        <td className="px-3 py-2">
                          <Link href={`/markets/${p.market.id}`} className="hover:text-primary">
                            <span className="line-clamp-1">{p.market.title}</span>
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-right number-mono">
                          {p.yesShares.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right number-mono">{p.noShares.toFixed(2)}</td>
                        <td className="w-40 px-3 py-2">
                          <ProbabilityBar
                            yes={p.probabilities.yes}
                            no={p.probabilities.no}
                            size="sm"
                            showLabels={false}
                          />
                        </td>
                        <td className="px-3 py-2 text-right number-mono">
                          {formatFp(p.markValue)}
                        </td>
                        <td
                          className={cn(
                            "px-3 py-2 text-right number-mono",
                            p.unrealizedPnL >= 0 ? "text-success" : "text-danger"
                          )}
                        >
                          {p.unrealizedPnL >= 0 ? "+" : ""}
                          {formatFp(p.unrealizedPnL)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent trades</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentTrades.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No trades yet.
            </p>
          ) : (
            <ul className="divide-y divide-white/5">
              {data.recentTrades.slice(0, 20).map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={t.side === "YES" ? "yes" : "no"}>{t.side}</Badge>
                    <span className="text-muted-foreground">{t.action}</span>
                    <Link
                      href={`/markets/${t.marketId}`}
                      className="line-clamp-1 hover:text-primary"
                    >
                      {t.market?.title ?? t.marketId}
                    </Link>
                  </div>
                  <div className="text-right text-xs text-muted-foreground number-mono">
                    {t.shares.toFixed(2)} sh · {Math.abs(t.cost).toFixed(2)} FP ·{" "}
                    {formatRelative(t.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "up" | "down";
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p
          className={cn(
            "mt-1 text-xl font-semibold tracking-tight number-mono",
            tone === "up" && "text-success",
            tone === "down" && "text-danger"
          )}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}
