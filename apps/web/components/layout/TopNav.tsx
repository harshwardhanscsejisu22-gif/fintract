"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, LineChart, LogOut, Search, ShieldCheck, Sparkles, Trophy, User2 } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { cn, formatFp } from "@/lib/utils";

const NAV_ITEMS: { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/markets", label: "Markets" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/analytics", label: "Analytics" },
];

export function TopNav() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-background/70 backdrop-blur-xl">
      <div className="container flex h-14 items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-white/5 text-foreground"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-white/5 text-foreground"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="hidden gap-2 md:inline-flex"
            onClick={() => router.push("/markets")}
          >
            <Search className="h-3.5 w-3.5" />
            Search markets
            <kbd className="ml-3 hidden rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium md:inline-block">
              /
            </kbd>
          </Button>

          {user ? (
            <>
              <Badge variant="default" className="gap-1.5 px-3 py-1 number-mono">
                <Sparkles className="h-3 w-3" />
                {formatFp(user.forecastPoints)} FP
              </Badge>
              <Button variant="ghost" size="icon" onClick={() => router.push("/portfolio")}>
                <LineChart className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => router.push("/notifications")}>
                <Bell className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="gap-2" onClick={() => router.push("/profile")}>
                <User2 className="h-4 w-4" />
                <span className="hidden md:inline">{user.username}</span>
                <ChevronDown className="hidden h-3.5 w-3.5 opacity-60 md:inline" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => router.push("/login")}>
                Sign in
              </Button>
              <Button size="sm" onClick={() => router.push("/signup")}>
                Sign up
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
