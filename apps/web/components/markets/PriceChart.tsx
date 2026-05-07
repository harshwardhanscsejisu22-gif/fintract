"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PriceTick } from "@/lib/types";

interface Props {
  ticks: PriceTick[];
  showNo?: boolean;
}

export function PriceChart({ ticks, showNo = false }: Props) {
  const data = ticks.map((t) => ({
    t: new Date(t.createdAt).toLocaleString(),
    yes: Number((t.yesPrice * 100).toFixed(2)),
    no: Number((t.noPrice * 100).toFixed(2)),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 16, right: 12, left: -8, bottom: 4 }}>
          <defs>
            <linearGradient id="grad-yes" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--yes))" stopOpacity={0.5} />
              <stop offset="100%" stopColor="hsl(var(--yes))" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="grad-no" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--no))" stopOpacity={0.4} />
              <stop offset="100%" stopColor="hsl(var(--no))" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
          <XAxis
            dataKey="t"
            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(15, 19, 35, 0.92)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 12,
              fontSize: 12,
            }}
            formatter={(value: unknown) => `${value}%`}
          />
          <Area
            type="monotone"
            dataKey="yes"
            stroke="hsl(var(--yes))"
            strokeWidth={2}
            fill="url(#grad-yes)"
            name="YES"
          />
          {showNo && (
            <Area
              type="monotone"
              dataKey="no"
              stroke="hsl(var(--no))"
              strokeWidth={2}
              fill="url(#grad-no)"
              name="NO"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
