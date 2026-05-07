"use client";

import { useEffect, useState } from "react";
import { Send, Heart, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import type { Comment } from "@/lib/types";
import { formatRelative } from "@/lib/utils";

export function CommentsThread({ marketId }: { marketId: string }) {
  const { user } = useAuth();
  const { push } = useToast();
  const [items, setItems] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api<{ items: Comment[] }>(`/api/markets/${marketId}/comments`)
      .then((data) => {
        if (!cancelled) setItems(data.items);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [marketId]);

  async function submit() {
    if (!body.trim()) return;
    setPosting(true);
    try {
      const res = await api<{ comment: Comment }>(`/api/markets/${marketId}/comments`, {
        method: "POST",
        body: { body: body.trim() },
        auth: "always",
      });
      setItems((c) => [res.comment, ...c]);
      setBody("");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not post comment";
      push({ kind: "error", message });
    } finally {
      setPosting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Discussion</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {user ? (
          <div className="space-y-2">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your forecast rationale, sources, or questions…"
              rows={3}
            />
            <div className="flex justify-end">
              <Button onClick={submit} disabled={posting || body.trim().length === 0} size="sm">
                <Send className="mr-1.5 h-3.5 w-3.5" /> Post
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Sign in to join the discussion.</p>
        )}

        {loading && <p className="text-sm text-muted-foreground">Loading comments…</p>}
        {!loading && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No comments yet — be the first.</p>
        )}

        <ul className="space-y-3">
          {items.map((c) => (
            <li key={c.id} className="rounded-lg border border-white/5 bg-secondary/30 p-3">
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-medium text-foreground">@{c.user.username}</span>
                <span>{formatRelative(c.createdAt)}</span>
              </div>
              <p className="text-sm">{c.body}</p>
              <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                <button className="inline-flex items-center gap-1 hover:text-foreground">
                  <Heart className="h-3 w-3" /> like
                </button>
                <button className="inline-flex items-center gap-1 hover:text-foreground">
                  <Flame className="h-3 w-3" /> insight
                </button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
