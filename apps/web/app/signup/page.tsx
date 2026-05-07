"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";

export default function SignupPage() {
  const { signup, requestOtp } = useAuth();
  const { push } = useToast();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await signup({ email, username, password: password || undefined });
      // Server already issued a verify OTP at signup; we also send a login OTP so user can sign in
      // immediately even if they skip password setup. Both flows accept the same input page.
      try {
        await requestOtp(email);
      } catch {
        /* non-fatal */
      }
      push({
        kind: "success",
        title: "Account created",
        message: "Verify your email with the OTP we sent (or check the backend console in dev).",
      });
      router.push(`/verify?email=${encodeURIComponent(email)}`);
    } catch (err) {
      const m = err instanceof ApiError ? err.message : "Sign-up failed";
      push({ kind: "error", message: m });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader>
          <CardTitle>Create your account</CardTitle>
          <CardDescription>
            Get 10,000 virtual Forecast Points to start. No real money — ever.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
                pattern="[a-zA-Z0-9_]{3,24}"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="pw">Password (optional — OTP login also works)</Label>
              <Input
                id="pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={password.length === 0 ? 0 : 8}
                className="mt-1"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
