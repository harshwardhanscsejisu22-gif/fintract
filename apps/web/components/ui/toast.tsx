"use client";

import * as React from "react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastKind = "success" | "error" | "info" | "warn";
interface Toast {
  id: string;
  kind: ToastKind;
  title?: string;
  message: string;
}

interface Ctx {
  push: (t: Omit<Toast, "id">) => void;
}

const ToastCtx = createContext<Ctx | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = useCallback((id: string) => {
    setItems((cur) => cur.filter((t) => t.id !== id));
  }, []);
  const push = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = Math.random().toString(36).slice(2);
      setItems((cur) => [...cur, { ...t, id }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              className={cn(
                "pointer-events-auto flex w-full max-w-sm gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-xl",
                t.kind === "success" &&
                  "border-success/30 bg-success/10 text-success-foreground",
                t.kind === "error" && "border-destructive/40 bg-destructive/10 text-destructive",
                t.kind === "info" && "border-white/10 bg-card text-card-foreground",
                t.kind === "warn" && "border-warn/30 bg-warn/10 text-warn"
              )}
            >
              <div className="mt-0.5">
                {t.kind === "success" && <CheckCircle2 className="h-4 w-4" />}
                {t.kind === "error" && <AlertTriangle className="h-4 w-4" />}
                {t.kind === "warn" && <AlertTriangle className="h-4 w-4" />}
                {t.kind === "info" && <Info className="h-4 w-4" />}
              </div>
              <div className="flex-1 min-w-0">
                {t.title && <p className="font-medium">{t.title}</p>}
                <p className="text-muted-foreground">{t.message}</p>
              </div>
              <button
                aria-label="dismiss"
                onClick={() => dismiss(t.id)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast(): Ctx {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be inside <ToastProvider>");
  return ctx;
}

// Re-export inert dismiss-on-route-change handler in app layout if desired
export function ToastViewport({ children }: { children?: React.ReactNode }) {
  useEffect(() => {}, []);
  return <>{children}</>;
}
