"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Brain, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketCard } from "@/components/markets/MarketCard";
import { api } from "@/lib/api";
import type { Market } from "@/lib/types";
import { formatFp } from "@/lib/utils";

export default function HomePage() {
  const [trending, setTrending] = useState<Market[]>([]);
  const [overview, setOverview] = useState<{
    users: number;
    activeMarkets: number;
    resolved: number;
    tradesToday: number;
    totalVolume: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api<{ items: Market[] }>("/api/markets/trending"),
      api<{
        users: number;
        activeMarkets: number;
        resolved: number;
        tradesToday: number;
        totalVolume: number;
      }>("/api/analytics/overview").catch(() => null),
    ])
      .then(([m, o]) => {
        setTrending(m.items);
        setOverview(o);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent p-8 md:p-14">
        <div className="absolute inset-0 -z-10 bg-grid-fade" />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl space-y-5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" />
            India's AI-powered forecast intelligence exchange
          </div>
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">
            Forecast the future.{" "}
            <span className="bg-gradient-to-br from-indigo-400 via-violet-400 to-cyan-300 bg-clip-text text-transparent">
              Earn reputation.
            </span>
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground md:text-lg">
            ForesightX is a legal-safe collective forecasting network — analysts and enthusiasts
            trade probability shares on RBI policy, IPL outcomes, AI mentions, monsoon onsets, and
            more, all using virtual Forecast Points. No betting. No real money. No withdrawals.
            Just a Bloomberg-style terminal for the wisdom of the crowd, augmented with AI.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/markets">
                Explore markets <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/signup">Create account</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href="/markets/new">Propose a market</Link>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              Virtual Forecast Points only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Brain className="h-3.5 w-3.5 text-primary" />
              On-platform AI summaries
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-warn" />
              Realtime AMM pricing
            </span>
          </div>
        </motion.div>
      </section>

      {overview && (
        <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatCard label="Active markets" value={String(overview.activeMarkets)} />
          <StatCard label="Resolved" value={String(overview.resolved)} />
          <StatCard label="Trades / 24h" value={String(overview.tradesToday)} />
          <StatCard label="Forecasters" value={String(overview.users)} />
          <StatCard label="Total volume" value={`${formatFp(overview.totalVolume)} FP`} />
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Trending markets</h2>
          <Link
            href="/markets"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trending.map((m) => (
              <MarketCard key={m.id} market={m} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight number-mono">{value}</p>
      </CardContent>
    </Card>
  );
}
