import { ReactNode } from "react";
import { TopNav } from "./TopNav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background grid-bg">
      <TopNav />
      <main className="container py-8">{children}</main>
      <footer className="container border-t border-white/5 py-8 text-center text-xs text-muted-foreground">
        <p>
          ForesightX — Forecast Intelligence Platform • Virtual points only • No real money,
          no withdrawals, no wagering.
        </p>
      </footer>
    </div>
  );
}
