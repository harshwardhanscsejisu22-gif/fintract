"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import type { LeaderboardEntry } from "@/lib/types";
import { formatFp, formatPct } from "@/lib/utils";

export function LeaderboardTable() {
  const [items, setItems] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api<{ items: LeaderboardEntry[] }>("/api/leaderboard")
      .then((d) => setItems(d.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const s = getSocket();
    s.on("leaderboard:update", load);
    return () => {
      s.off("leaderboard:update", load);
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top forecasters</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">User</th>
                  <th className="px-3 py-2 font-medium text-right">Reputation</th>
                  <th className="px-3 py-2 font-medium text-right">Win rate</th>
                  <th className="px-3 py-2 font-medium text-right">Forecast Points</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-white/5 hover:bg-white/5"
                  >
                    <td className="px-3 py-2 font-medium text-muted-foreground">{row.rank}</td>
                    <td className="px-3 py-2 font-medium">@{row.username}</td>
                    <td className="px-3 py-2 text-right number-mono">
                      {formatFp(row.reputation, { decimals: 0 })}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Badge
                        variant={
                          row.winRate >= 0.6 ? "success" : row.winRate >= 0.45 ? "default" : "secondary"
                        }
                      >
                        {row.resolvedTrades > 0 ? formatPct(row.winRate) : "—"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-right number-mono">
                      {formatFp(row.forecastPoints)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
