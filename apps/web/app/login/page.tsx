"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const { loginWithPassword, requestOtp, verifyOtp } = useAuth();
  const { push } = useToast();
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  async function onPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await loginWithPassword(email, password);
      push({ kind: "success", message: "Signed in" });
      router.push(next);
    } catch (err) {
      const m = err instanceof ApiError ? err.message : "Sign-in failed";
      push({ kind: "error", message: m });
    } finally {
      setLoading(false);
    }
  }

  async function onSendOtp() {
    setLoading(true);
    try {
      await requestOtp(email);
      setOtpSent(true);
      push({ kind: "info", title: "OTP sent", message: "Check your email or backend console (dev)." });
    } catch (err) {
      const m = err instanceof ApiError ? err.message : "Could not send OTP";
      push({ kind: "error", message: m });
    } finally {
      setLoading(false);
    }
  }

  async function onVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await verifyOtp(email, otpCode, "login");
      push({ kind: "success", message: "Signed in" });
      router.push(next);
    } catch (err) {
      const m = err instanceof ApiError ? err.message : "Invalid OTP";
      push({ kind: "error", message: m });
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-md py-8"
    >
      <Card>
        <CardHeader>
          <CardTitle>Welcome back</CardTitle>
          <CardDescription>Sign in to trade probability shares with virtual points.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="password">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="password">Password</TabsTrigger>
              <TabsTrigger value="otp">Email OTP</TabsTrigger>
            </TabsList>
            <TabsContent value="password" className="mt-4">
              <form onSubmit={onPassword} className="space-y-4">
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
                  <Label htmlFor="pw">Password</Label>
                  <Input
                    id="pw"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="mt-1"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="otp" className="mt-4">
              {!otpSent ? (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="emailOtp">Email</Label>
                    <Input
                      id="emailOtp"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <Button onClick={onSendOtp} className="w-full" disabled={loading || !email}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send OTP"}
                  </Button>
                </div>
              ) : (
                <form onSubmit={onVerifyOtp} className="space-y-4">
                  <div>
                    <Label htmlFor="code">6-digit code</Label>
                    <Input
                      id="code"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                      className="mt-1 text-center text-lg tracking-[0.4em]"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading || otpCode.length !== 6}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & sign in"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setOtpSent(false)}
                  >
                    Use a different email
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            New here?{" "}
            <Link href="/signup" className="text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
