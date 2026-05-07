"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import type { Market } from "@/lib/types";
import { formatFp, formatRelative } from "@/lib/utils";

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { push } = useToast();
  const [pending, setPending] = useState<Market[]>([]);
  const [analytics, setAnalytics] = useState<{
    counts: { users: number; markets: number; trades: number; comments: number };
    byStatus: { status: string; _count: number }[];
  } | null>(null);

  const loadAll = useCallback(() => {
    api<{ items: Market[] }>("/api/admin/markets/pending", { auth: "always" })
      .then((d) => setPending(d.items))
      .catch(() => undefined);
    api<{
      counts: { users: number; markets: number; trades: number; comments: number };
      byStatus: { status: string; _count: number }[];
    }>("/api/admin/analytics", { auth: "always" })
      .then(setAnalytics)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== "ADMIN" && user.role !== "MOD"))) {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user?.role === "ADMIN" || user?.role === "MOD") loadAll();
  }, [user, loadAll]);

  if (authLoading || !user || (user.role !== "ADMIN" && user.role !== "MOD")) {
    return null;
  }

  async function action(path: string, body?: unknown) {
    try {
      await api(path, { method: "POST", body, auth: "always" });
      push({ kind: "success", message: "Done" });
      loadAll();
    } catch (err) {
      push({ kind: "error", message: err instanceof ApiError ? err.message : "Failed" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ShieldAlert className="h-6 w-6 text-warn" />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Admin dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Approve, reject, feature, and resolve markets. Monitor system metrics.
          </p>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Users" value={String(analytics.counts.users)} />
          <StatCard label="Markets" value={String(analytics.counts.markets)} />
          <StatCard label="Trades" value={String(analytics.counts.trades)} />
          <StatCard label="Comments" value={String(analytics.counts.comments)} />
        </div>
      )}

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending review ({pending.length})</TabsTrigger>
          <TabsTrigger value="resolve">Resolve markets</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4 space-y-3">
          {pending.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Nothing pending — all clear.
              </CardContent>
            </Card>
          )}
          {pending.map((m) => (
            <Card key={m.id}>
              <CardHeader>
                <CardTitle className="line-clamp-1 text-base">{m.title}</CardTitle>
                <CardDescription>
                  by @{m.createdBy?.username} · ends {formatRelative(m.expiresAt)} · category{" "}
                  {m.category.name}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">{m.description}</p>
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Resolution:</span>{" "}
                  {m.resolutionCriteria}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button size="sm" onClick={() => action(`/api/admin/markets/${m.id}/approve`)}>
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      action(`/api/admin/markets/${m.id}/reject`, { reason: "Rejected by admin" })
                    }
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      action(`/api/admin/markets/${m.id}/feature`, { featured: !m.featured })
                    }
                  >
                    {m.featured ? "Unfeature" : "Feature"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="resolve" className="mt-4 space-y-3">
          <ResolvePanel />
        </TabsContent>
      </Tabs>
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

function ResolvePanel() {
  const { push } = useToast();
  const [items, setItems] = useState<Market[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(() => {
    api<{ items: Market[] }>("/api/markets", { query: { status: "ACTIVE", pageSize: 50 } })
      .then((d) => setItems(d.items))
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function resolve(id: string, outcome: "YES" | "NO" | "INVALID") {
    setBusy(id);
    try {
      await api(`/api/admin/markets/${id}/resolve`, {
        method: "POST",
        body: { outcome },
        auth: "always",
      });
      push({ kind: "success", message: `Resolved ${outcome}` });
      load();
    } catch (err) {
      push({ kind: "error", message: err instanceof ApiError ? err.message : "Failed" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {items.map((m) => (
        <Card key={m.id}>
          <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <p className="line-clamp-1 font-medium">{m.title}</p>
              <p className="text-xs text-muted-foreground">
                {m.category.name} · ends {formatRelative(m.expiresAt)} · vol {formatFp(m.volume)} FP
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{m.status}</Badge>
              <Button
                size="sm"
                variant="yes"
                disabled={busy === m.id}
                onClick={() => resolve(m.id, "YES")}
              >
                {busy === m.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "YES"}
              </Button>
              <Button
                size="sm"
                variant="no"
                disabled={busy === m.id}
                onClick={() => resolve(m.id, "NO")}
              >
                NO
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy === m.id}
                onClick={() => resolve(m.id, "INVALID")}
              >
                Invalid
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
