"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { MarketCard } from "@/components/markets/MarketCard";
import { api } from "@/lib/api";
import type { Category, Market } from "@/lib/types";

const SORT_OPTIONS = [
  { value: "trending", label: "Trending" },
  { value: "new", label: "Newest" },
  { value: "expiring", label: "Expiring soon" },
  { value: "volume", label: "Most volume" },
] as const;

type Sort = (typeof SORT_OPTIONS)[number]["value"];

export default function MarketsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Market[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<Sort>("trending");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ categories: Category[] }>("/api/markets/categories").then((d) =>
      setCategories(d.categories)
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const handle = setTimeout(() => {
      api<{ items: Market[] }>("/api/markets", {
        query: {
          search: search || undefined,
          category: activeCategory,
          sort,
          status: "ACTIVE",
        },
      })
        .then((d) => {
          if (!cancelled) setItems(d.items);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [search, activeCategory, sort]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Markets</h1>
          <p className="text-sm text-muted-foreground">
            Trade probability shares with virtual Forecast Points across politics, economy, AI,
            cricket, monsoon, and more.
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search markets…"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {SORT_OPTIONS.map((s) => (
                <Button
                  key={s.value}
                  size="sm"
                  variant={sort === s.value ? "secondary" : "ghost"}
                  onClick={() => setSort(s.value)}
                >
                  {s.label}
                </Button>
              ))}
              <Link href="/markets/new">
                <Button size="sm">+ Propose</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Badge
            variant={activeCategory === undefined ? "default" : "outline"}
            onClick={() => setActiveCategory(undefined)}
            className="cursor-pointer"
          >
            All
          </Badge>
          {categories.map((c) => (
            <Badge
              key={c.id}
              variant={activeCategory === c.slug ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => setActiveCategory(c.slug)}
            >
              {c.emoji} {c.name}
            </Badge>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No markets match your filters. Try a different sort or propose a new market.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((m) => (
            <MarketCard key={m.id} market={m} />
          ))}
        </div>
      )}
    </div>
  );
}
