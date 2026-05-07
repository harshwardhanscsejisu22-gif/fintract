"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useToast } from "@/components/ui/toast";
import type { Notification } from "@/lib/types";
import { formatRelative } from "@/lib/utils";

export default function NotificationsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { push } = useToast();
  const [items, setItems] = useState<Notification[]>([]);

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/notifications");
  }, [loading, user, router]);

  const load = () => {
    api<{ items: Notification[] }>("/api/notifications", { auth: "always" })
      .then((d) => setItems(d.items))
      .catch(() => undefined);
  };

  useEffect(() => {
    if (user) load();
    const s = getSocket();
    const onNew = (n: Notification | { marketId: string }) => {
      load();
      if ("title" in n) push({ kind: "info", title: n.title, message: n.body });
    };
    s.on("notification:new", onNew);
    return () => {
      s.off("notification:new", onNew);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function readAll() {
    try {
      await api("/api/notifications/read-all", { method: "POST", auth: "always" });
      load();
    } catch (err) {
      push({ kind: "error", message: err instanceof ApiError ? err.message : "Failed" });
    }
  }

  if (!user) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Market resolutions, trade confirmations, AI insights, and more.
          </p>
        </div>
        <Button variant="outline" onClick={readAll}>
          Mark all read
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No notifications yet.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {items.map((n) => (
                <li key={n.id} className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={n.read ? "outline" : "default"}>{n.type}</Badge>
                      <p className="font-medium">{n.title}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelative(n.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
