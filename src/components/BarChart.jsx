import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { getMonthlyData } from "../data/mockData";

export default function BarChart() {
  const { state } = useApp();
  const data = getMonthlyData(state.transactions);
  const [hovered, setHovered] = useState(null);

  const maxVal = Math.max(...data.flatMap((d) => [d.income, d.expense]));
  const fmt = (n) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

  return (
    <div className="chart-card">
      <div className="chart-title-row">
        <div>
          <h3 className="chart-title">Monthly Overview</h3>
          <p className="chart-sub">Income vs Expenses by month</p>
        </div>
        <div className="chart-legend">
          <span className="legend-item">
            <span className="legend-dot" style={{ background: "#5b8dee" }} />
            Income
          </span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: "#ef4444" }} />
            Expenses
          </span>
        </div>
      </div>

      <div className="bar-chart-wrap">
        {data.map((d, i) => (
          <div
            key={d.month}
            className="bar-group"
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            {hovered === i && (
              <div className="bar-tooltip">
                <div className="tooltip-month">{d.label}</div>
                <div className="tooltip-row">
                  <span style={{ color: "#5b8dee" }}>Income</span>
                  <span>{fmt(d.income)}</span>
                </div>
                <div className="tooltip-row">
                  <span style={{ color: "#ef4444" }}>Expenses</span>
                  <span>{fmt(d.expense)}</span>
                </div>
                <div className="tooltip-row" style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 6, marginTop: 4 }}>
                  <span>Saved</span>
                  <span style={{ color: d.balance >= 0 ? "#22c55e" : "#ef4444" }}>
                    {fmt(d.balance)}
                  </span>
                </div>
              </div>
            )}
            <div className="bars">
              <div
                className="bar bar-income"
                style={{ height: `${(d.income / maxVal) * 100}%` }}
              />
              <div
                className="bar bar-expense"
                style={{ height: `${(d.expense / maxVal) * 100}%` }}
              />
            </div>
            <div className="bar-label">{d.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
