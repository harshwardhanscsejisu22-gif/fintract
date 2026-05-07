import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatFp(n: number, opts?: { decimals?: number }): string {
  const d = opts?.decimals ?? 2;
  if (!Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(2)}K`;
  return n.toFixed(d);
}

export function formatPct(p: number, decimals = 1): string {
  if (!Number.isFinite(p)) return "—";
  return `${(p * 100).toFixed(decimals)}%`;
}

export function formatRelative(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = d.getTime() - Date.now();
  const sec = Math.round(diff / 1000);
  const abs = Math.abs(sec);
  const fmt = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < 60) return fmt.format(sec, "second");
  if (abs < 3600) return fmt.format(Math.round(sec / 60), "minute");
  if (abs < 86400) return fmt.format(Math.round(sec / 3600), "hour");
  if (abs < 86400 * 30) return fmt.format(Math.round(sec / 86400), "day");
  if (abs < 86400 * 365) return fmt.format(Math.round(sec / (86400 * 30)), "month");
  return fmt.format(Math.round(sec / (86400 * 365)), "year");
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}
