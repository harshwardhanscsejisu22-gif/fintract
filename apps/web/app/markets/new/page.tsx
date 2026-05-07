"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/toast";
import { api, ApiError } from "@/lib/api";
import type { Category, Market } from "@/lib/types";

export default function CreateMarketPage() {
  const { user, loading: authLoading } = useAuth();
  const { push } = useToast();
  const router = useRouter();

  const [cats, setCats] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [resolutionCriteria, setResolutionCriteria] = useState("");
  const [resolutionSource, setResolutionSource] = useState("");
  const [resolutionKeywords, setResolutionKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [categorySlug, setCategorySlug] = useState("politics");
  const [expiresAt, setExpiresAt] = useState<string>(() => {
    const d = new Date(Date.now() + 14 * 86400 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api<{ categories: Category[] }>("/api/markets/categories").then((d) => setCats(d.categories));
  }, []);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login?next=/markets/new");
  }, [authLoading, user, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const m = await api<{ market: Market }>(`/api/markets`, {
        method: "POST",
        auth: "always",
        body: {
          title,
          description,
          resolutionCriteria,
          resolutionSource: resolutionSource || undefined,
          resolutionKeywords: resolutionKeywords
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          tags: tags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          categorySlug,
          expiresAt: new Date(expiresAt).toISOString(),
        },
      });
      push({
        kind: "success",
        title: "Market submitted",
        message: "An admin will review it shortly. You'll be notified when it goes live.",
      });
      router.push(`/markets/${m.market.id}`);
    } catch (err) {
      push({
        kind: "error",
        message: err instanceof ApiError ? err.message : "Could not create market",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl py-4">
      <Card>
        <CardHeader>
          <CardTitle>Propose a new market</CardTitle>
          <CardDescription>
            Submit a market for admin review. Once approved it goes live with seed liquidity for
            users to trade.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={8}
                maxLength={200}
                placeholder='e.g. "Will RBI cut repo rate this quarter?"'
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="desc">Description</Label>
              <Textarea
                id="desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                minLength={10}
                rows={4}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="rc">Resolution criteria</Label>
              <Textarea
                id="rc"
                value={resolutionCriteria}
                onChange={(e) => setResolutionCriteria(e.target.value)}
                required
                rows={3}
                placeholder="What event, source, or measurement determines YES vs NO?"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="rs">Resolution source URL (optional)</Label>
                <Input
                  id="rs"
                  type="url"
                  value={resolutionSource}
                  onChange={(e) => setResolutionSource(e.target.value)}
                  placeholder="https://…"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="cat">Category</Label>
                <select
                  id="cat"
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-secondary/40 px-3 text-sm"
                >
                  {cats.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.emoji} {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="kw">Resolution keywords (comma-separated)</Label>
                <Input
                  id="kw"
                  value={resolutionKeywords}
                  onChange={(e) => setResolutionKeywords(e.target.value)}
                  placeholder="ai, semiconductor"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input
                  id="tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="rbi, monetary"
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="exp">Expiry (date / time)</Label>
              <Input
                id="exp"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                required
                className="mt-1"
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit for review"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
