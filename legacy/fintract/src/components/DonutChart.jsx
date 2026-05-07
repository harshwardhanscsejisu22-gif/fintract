import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { getCategorySpending } from "../data/mockData";

export default function DonutChart() {
  const { state } = useApp();
  const data = getCategorySpending(state.transactions);
  const [hovered, setHovered] = useState(null);

  const total = data.reduce((s, d) => s + d.amount, 0);
  const fmt = (n) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

  const size = 160;
  const r = 60;
  const cx = size / 2;
  const cy = size / 2;
  const strokeW = 22;
  const circumference = 2 * Math.PI * r;

  let cumulative = 0;
  const segments = data.map((d) => {
    const pct = d.amount / total;
    const dash = pct * circumference;
    const gap = circumference - dash;
    const offset = circumference - cumulative * circumference;
    cumulative += pct;
    return { ...d, dash, gap, offset, pct };
  });

  const active = hovered !== null ? data[hovered] : null;

  return (
    <div className="chart-card">
      <div className="chart-title-row">
        <div>
          <h3 className="chart-title">Spending Breakdown</h3>
          <p className="chart-sub">By category</p>
        </div>
      </div>

      <div className="donut-wrap">
        <div className="donut-svg-wrap">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(128,128,128,0.1)" strokeWidth={strokeW} />
            {segments.map((seg, i) => (
              <circle
                key={seg.name}
                cx={cx} cy={cy} r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={hovered === i ? strokeW + 4 : strokeW}
                strokeDasharray={`${seg.dash} ${seg.gap}`}
                strokeDashoffset={seg.offset}
                strokeLinecap="butt"
                style={{ transition: "stroke-width 0.2s ease", cursor: "pointer" }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              />
            ))}
          </svg>
          <div className="donut-center">
            {active ? (
              <>
                <div className="donut-active-val">{fmt(active.amount)}</div>
                <div className="donut-active-label">{active.name.split(" ")[0]}</div>
              </>
            ) : (
              <>
                <div className="donut-total">{fmt(total)}</div>
                <div className="donut-total-label">Total</div>
              </>
            )}
          </div>
        </div>

        <div className="donut-legend">
          {data.slice(0, 6).map((d, i) => (
            <div
              key={d.name}
              className={`donut-legend-item ${hovered === i ? "active" : ""}`}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              <span className="legend-color" style={{ background: d.color }} />
              <span className="legend-name">{d.name}</span>
              <span className="legend-pct">{Math.round((d.amount / total) * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
