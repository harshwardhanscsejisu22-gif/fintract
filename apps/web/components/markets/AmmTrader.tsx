"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api";
import { cn, formatFp, formatPct } from "@/lib/utils";
import type { Market, QuoteResult, Side, Trade, Position } from "@/lib/types";

interface Props {
  market: Market;
  position: Position | null;
  onTradeComplete?: (trade: Trade, market: Market) => void;
}

export function AmmTrader({ market, position, onTradeComplete }: Props) {
  const { user, refresh } = useAuth();
  const { push } = useToast();
  const [side, setSide] = useState<Side>("YES");
  const [action, setAction] = useState<"BUY" | "SELL">("BUY");
  const [fpAmount, setFpAmount] = useState<number>(100);
  const [shares, setShares] = useState<number>(50);
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const sharesAvailable = useMemo(() => {
    if (!position) return 0;
    return side === "YES" ? position.yesShares : position.noShares;
  }, [position, side]);

  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(() => {
      const goodInput = action === "BUY" ? fpAmount > 0 : shares > 0;
      if (!goodInput) {
        setQuote(null);
        return;
      }
      setQuoteLoading(true);
      api<QuoteResult>(`/api/markets/${market.id}/trades/quote`, {
        method: "POST",
        body:
          action === "BUY"
            ? { side, action, fpAmount }
            : { side, action, shares },
      })
        .then((res) => {
          if (!cancelled) setQuote(res);
        })
        .catch(() => {
          if (!cancelled) setQuote(null);
        })
        .finally(() => {
          if (!cancelled) setQuoteLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [market.id, side, action, fpAmount, shares]);

  async function submit() {
    if (!user) {
      push({ kind: "info", message: "Please sign in to trade." });
      return;
    }
    setSubmitting(true);
    try {
      const result = await api<{ trade: Trade; probabilities: { yes: number; no: number } }>(
        `/api/markets/${market.id}/trades`,
        {
          method: "POST",
          auth: "always",
          body:
            action === "BUY"
              ? { side, action: "BUY", fpAmount }
              : { side, action: "SELL", shares },
        }
      );
      push({
        kind: "success",
        title: action === "BUY" ? "Position opened" : "Position closed",
        message: `${action} ${side} • ${result.trade.shares.toFixed(2)} shares`,
      });
      void refresh();
      onTradeComplete?.(result.trade, market);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Trade failed";
      push({ kind: "error", title: "Trade rejected", message });
    } finally {
      setSubmitting(false);
    }
  }

  const priceYes = market.probabilities.yes;
  const priceNo = market.probabilities.no;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-base">
          <span>Trade ticket</span>
          <Badge variant="outline" className="number-mono">
            YES {formatPct(priceYes)} · NO {formatPct(priceNo)}
          </Badge>
        </CardTitle>
        <CardDescription>
          Virtual points only — buy or sell probability shares using the AMM curve.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs value={action} onValueChange={(v) => setAction(v as "BUY" | "SELL")}>
          <TabsList className="grid grid-cols-2">
            <TabsTrigger value="BUY">Buy</TabsTrigger>
            <TabsTrigger value="SELL" disabled={(position?.yesShares ?? 0) + (position?.noShares ?? 0) <= 0}>
              Sell
            </TabsTrigger>
          </TabsList>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={side === "YES" ? "yes" : "outline"}
              onClick={() => setSide("YES")}
              className="h-12 text-base"
            >
              YES <span className="ml-2 text-xs opacity-70">{formatPct(priceYes)}</span>
            </Button>
            <Button
              type="button"
              variant={side === "NO" ? "no" : "outline"}
              onClick={() => setSide("NO")}
              className="h-12 text-base"
            >
              NO <span className="ml-2 text-xs opacity-70">{formatPct(priceNo)}</span>
            </Button>
          </div>

          <TabsContent value="BUY" className="mt-4 space-y-3">
            <div>
              <Label htmlFor="fp">Spend (Forecast Points)</Label>
              <Input
                id="fp"
                type="number"
                min={1}
                step={1}
                value={fpAmount}
                onChange={(e) => setFpAmount(Number(e.target.value) || 0)}
                className="mt-1"
              />
              {user && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Balance: <span className="number-mono">{formatFp(user.forecastPoints)} FP</span>
                </p>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[10, 50, 100, 500].map((v) => (
                <Button key={v} variant="secondary" size="sm" onClick={() => setFpAmount(v)}>
                  {v}
                </Button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="SELL" className="mt-4 space-y-3">
            <div>
              <Label htmlFor="sh">Sell shares</Label>
              <Input
                id="sh"
                type="number"
                min={0}
                step={1}
                value={shares}
                onChange={(e) => setShares(Number(e.target.value) || 0)}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Holdings ({side}): <span className="number-mono">{formatFp(sharesAvailable)}</span>
              </p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[0.25, 0.5, 0.75, 1].map((p) => (
                <Button
                  key={p}
                  variant="secondary"
                  size="sm"
                  disabled={sharesAvailable <= 0}
                  onClick={() => setShares(Number((sharesAvailable * p).toFixed(2)))}
                >
                  {p === 1 ? "Max" : `${p * 100}%`}
                </Button>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <div className="rounded-lg border border-white/5 bg-secondary/40 p-3 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-muted-foreground">Quote</span>
            {quoteLoading && <Loader2 className="h-3 w-3 animate-spin" />}
          </div>
          {quote ? (
            <div className="grid grid-cols-2 gap-y-1 number-mono">
              <span className="text-muted-foreground">Shares</span>
              <span className="text-right">{quote.shares.toFixed(3)}</span>
              <span className="text-muted-foreground">{action === "BUY" ? "Cost" : "Proceeds"}</span>
              <span className="text-right">{Math.abs(quote.cost).toFixed(2)} FP</span>
              <span className="text-muted-foreground">Avg price</span>
              <span className="text-right">
                {action === "BUY"
                  ? formatPct(quote.cost / Math.max(quote.shares, 1e-9))
                  : formatPct(Math.abs(quote.cost) / Math.max(quote.shares, 1e-9))}
              </span>
              <span className="text-muted-foreground">Slippage → new {side}</span>
              <span className={cn("text-right", side === "YES" ? "text-yes" : "text-no")}>
                {formatPct(side === "YES" ? quote.probabilities.yes : quote.probabilities.no)}
              </span>
            </div>
          ) : (
            <p className="text-muted-foreground">Enter an amount to preview…</p>
          )}
        </div>

        <Button
          className="w-full"
          variant={side === "YES" ? "yes" : "no"}
          size="lg"
          disabled={submitting || !quote}
          onClick={submit}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : !user ? (
            "Sign in to trade"
          ) : (
            `${action} ${side} • ${quote ? quote.shares.toFixed(2) : "—"} shares`
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
