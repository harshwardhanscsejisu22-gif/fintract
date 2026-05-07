"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import type { Trade } from "@/lib/types";
import { formatFp, formatRelative } from "@/lib/utils";

export function TradeFeed({ marketId }: { marketId: string }) {
  const [items, setItems] = useState<Trade[]>([]);

  useEffect(() => {
    let cancelled = false;
    api<{ items: Trade[] }>(`/api/markets/${marketId}/trades`)
      .then((data) => {
        if (!cancelled) setItems(data.items);
      })
      .catch(() => undefined);

    const socket = getSocket();
    socket.emit("market:subscribe", marketId);
    const onTrade = (t: Trade & { marketId: string }) => {
      if (t.marketId && t.marketId !== marketId) return;
      setItems((cur) => [t as Trade, ...cur].slice(0, 30));
    };
    socket.on("market:trade", onTrade);
    return () => {
      cancelled = true;
      socket.emit("market:unsubscribe", marketId);
      socket.off("market:trade", onTrade);
    };
  }, [marketId]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live trade feed</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">No trades yet — be first.</p>
        )}
        <ul className="divide-y divide-white/5">
          {items.slice(0, 20).map((t) => (
            <li key={t.id} className="flex items-center justify-between py-2 text-sm">
              <div className="flex items-center gap-2">
                <Badge variant={t.side === "YES" ? "yes" : "no"}>{t.side}</Badge>
                <span className="text-muted-foreground">{t.action}</span>
                <span className="number-mono">{t.shares.toFixed(2)} sh</span>
              </div>
              <div className="text-right text-xs text-muted-foreground number-mono">
                {Math.abs(t.cost).toFixed(2)} FP · {formatRelative(t.createdAt)}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
