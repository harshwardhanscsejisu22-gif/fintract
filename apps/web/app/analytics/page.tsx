"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { HeatmapGrid } from "@/components/analytics/HeatmapGrid";
import { TrendChart } from "@/components/analytics/TrendChart";
import { api } from "@/lib/api";
import { formatFp } from "@/lib/utils";

interface Overview {
  users: number;
  activeMarkets: number;
  resolved: number;
  tradesToday: number;
  totalVolume: number;
}

export default function AnalyticsPage() {
  const [o, setO] = useState<Overview | null>(null);
  useEffect(() => {
    api<Overview>("/api/analytics/overview").then(setO);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Platform-wide metrics, category heatmap, and 14-day activity trends.
        </p>
      </div>

      {o && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label="Forecasters" value={String(o.users)} />
          <Stat label="Active markets" value={String(o.activeMarkets)} />
          <Stat label="Resolved" value={String(o.resolved)} />
          <Stat label="Trades / 24h" value={String(o.tradesToday)} />
          <Stat label="Total volume" value={`${formatFp(o.totalVolume)} FP`} />
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <HeatmapGrid />
        <TrendChart />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-semibold tracking-tight number-mono">{value}</p>
      </CardContent>
    </Card>
  );
}
