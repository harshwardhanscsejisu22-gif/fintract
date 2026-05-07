"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProbabilityBar } from "./ProbabilityBar";
import type { Market } from "@/lib/types";
import { formatFp, formatRelative } from "@/lib/utils";
import { Sparkles, MessagesSquare, ArrowUpRight } from "lucide-react";

export function MarketCard({ market }: { market: Market }) {
  const cat = market.category;
  return (
    <Link href={`/markets/${market.id}`} className="group">
      <Card className="h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-white/15">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="outline"
              className="gap-1 border-white/10"
              style={{ color: cat?.color ?? undefined }}
            >
              <span>{cat?.emoji}</span>
              <span>{cat?.name}</span>
            </Badge>
            {market.featured && <Badge variant="default">Featured</Badge>}
          </div>
          <h3 className="line-clamp-2 text-base font-semibold leading-snug group-hover:text-primary">
            {market.title}
          </h3>
          <p className="line-clamp-2 text-xs text-muted-foreground">{market.description}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <ProbabilityBar yes={market.probabilities.yes} no={market.probabilities.no} />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="inline-flex items-center gap-3 number-mono">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                {formatFp(market.volume)} vol
              </span>
              <span className="inline-flex items-center gap-1">
                <MessagesSquare className="h-3 w-3" />
                {market._count?.comments ?? 0}
              </span>
            </div>
            <span className="inline-flex items-center gap-1">
              ends {formatRelative(market.expiresAt)}
              <ArrowUpRight className="h-3 w-3 opacity-50 transition-opacity group-hover:opacity-100" />
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
