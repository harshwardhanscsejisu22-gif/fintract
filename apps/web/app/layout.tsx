import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/ui/toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "ForesightX — Forecast Intelligence Platform",
  description:
    "AI-powered forecast intelligence platform for India. Virtual points only — no real money, no betting, no withdrawals.",
  keywords: [
    "forecast",
    "prediction intelligence",
    "AI forecasting",
    "probability market",
    "India",
  ],
  openGraph: {
    title: "ForesightX",
    description: "AI-powered forecast intelligence platform.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0e1f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} dark`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <AuthProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
