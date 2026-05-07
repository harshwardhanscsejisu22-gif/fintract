"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { formatFp } from "@/lib/utils";

interface Cell {
  slug: string;
  name: string;
  emoji?: string | null;
  color?: string | null;
  markets: number;
  volume: number;
}

export function HeatmapGrid() {
  const [cells, setCells] = useState<Cell[]>([]);

  useEffect(() => {
    api<{ cells: Cell[] }>("/api/analytics/heatmap").then((d) => setCells(d.cells));
  }, []);

  const max = Math.max(1, ...cells.map((c) => c.volume));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Category heatmap</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {cells.map((c) => {
            const intensity = c.volume / max;
            return (
              <div
                key={c.slug}
                className="rounded-xl border border-white/5 p-3 transition-transform hover:-translate-y-0.5"
                style={{
                  background: `linear-gradient(135deg, ${
                    c.color ?? "#6366f1"
                  }${Math.round(intensity * 90 + 16)
                    .toString(16)
                    .padStart(2, "0")} 0%, rgba(15,19,35,0.4) 100%)`,
                }}
              >
                <div className="mb-1 flex items-center gap-1.5 text-sm">
                  <span>{c.emoji}</span>
                  <span className="font-medium">{c.name}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {c.markets} markets · {formatFp(c.volume)} vol
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
