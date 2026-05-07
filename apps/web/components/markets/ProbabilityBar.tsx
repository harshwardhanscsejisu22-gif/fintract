"use client";

import { motion } from "framer-motion";
import { cn, formatPct } from "@/lib/utils";

interface Props {
  yes: number;
  no: number;
  size?: "sm" | "md" | "lg";
  showLabels?: boolean;
}

export function ProbabilityBar({ yes, no, size = "md", showLabels = true }: Props) {
  const total = yes + no || 1;
  const yesPct = (yes / total) * 100;

  return (
    <div className="w-full">
      {showLabels && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-yes number-mono">YES {formatPct(yes, 1)}</span>
          <span className="font-medium text-no number-mono">{formatPct(no, 1)} NO</span>
        </div>
      )}
      <div
        className={cn(
          "relative overflow-hidden rounded-full bg-secondary",
          size === "sm" && "h-1.5",
          size === "md" && "h-2.5",
          size === "lg" && "h-3.5"
        )}
      >
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-400 to-emerald-500"
          initial={{ width: 0 }}
          animate={{ width: `${yesPct}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 22 }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 bg-gradient-to-l from-rose-500/80 to-rose-500/0"
          style={{ width: `${100 - yesPct}%`, opacity: 0.18 }}
        />
      </div>
    </div>
  );
}
