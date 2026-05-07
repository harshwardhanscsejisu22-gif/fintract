import React from "react";
import { useApp } from "../context/AppContext";
import { getMonthlyData, getCategorySpending } from "../data/mockData";

function InsightCard({ icon, title, value, sub, color }) {
  return (
    <div className="insight-card" style={{ "--c": color }}>
      <div className="insight-icon" style={{ background: color + "18", color }}>{icon}</div>
      <div className="insight-body">
        <div className="insight-title">{title}</div>
        <div className="insight-value">{value}</div>
        <div className="insight-sub">{sub}</div>
      </div>
    </div>
  );
}

export default function Insights() {
  const { state } = useApp();
  const monthly = getMonthlyData(state.transactions);
  const cats = getCategorySpending(state.transactions);
  const fmt = (n) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

  const topCat = cats[0];
  const lastTwo = monthly.slice(-2);
  const thisMonth = lastTwo[1] || lastTwo[0];
  const prevMonth = lastTwo[0];
  const expenseChange = prevMonth
    ? Math.round(((thisMonth.expense - prevMonth.expense) / prevMonth.expense) * 100)
    : 0;

  const totalIncome = state.transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = state.transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome * 100).toFixed(1) : 0;

  const avgMonthlyExpense = monthly.length > 0
    ? Math.round(monthly.reduce((s, m) => s + m.expense, 0) / monthly.length)
    : 0;

  const insights = [
    {
      icon: "🏆",
      title: "Top Spending Category",
      value: topCat?.name || "—",
      sub: topCat ? `${fmt(topCat.amount)} spent total` : "No data",
      color: "#e07b54",
    },
    {
      icon: expenseChange > 0 ? "📈" : "📉",
      title: "Month-on-Month Change",
      value: `${expenseChange > 0 ? "+" : ""}${expenseChange}%`,
      sub: `Expenses vs last month (${prevMonth?.label || "—"})`,
      color: expenseChange > 0 ? "#ef4444" : "#22c55e",
    },
    {
      icon: "💰",
      title: "Savings Rate",
      value: `${savingsRate}%`,
      sub: savingsRate >= 20 ? "Above the 20% benchmark!" : "Try to save at least 20%",
      color: "#a855f7",
    },
    {
      icon: "📊",
      title: "Avg Monthly Spend",
      value: fmt(avgMonthlyExpense),
      sub: `Across ${monthly.length} months tracked`,
      color: "#5b8dee",
    },
  ];

  return (
    <div className="insights-section">
      <div className="insights-grid">
        {insights.map((ins) => (
          <InsightCard key={ins.title} {...ins} />
        ))}
      </div>

      <div className="monthly-table-card">
        <h3 className="chart-title" style={{ marginBottom: 16 }}>Monthly Comparison</h3>
        <div className="monthly-table-wrap">
          <table className="monthly-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Income</th>
                <th>Expenses</th>
                <th>Saved</th>
                <th>Rate</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((m) => {
                const rate = m.income > 0 ? Math.round(((m.income - m.expense) / m.income) * 100) : 0;
                return (
                  <tr key={m.month}>
                    <td className="month-label">{m.label}</td>
                    <td style={{ color: "#22c55e" }}>₹{m.income.toLocaleString("en-IN")}</td>
                    <td style={{ color: "#ef4444" }}>₹{m.expense.toLocaleString("en-IN")}</td>
                    <td style={{ color: m.balance >= 0 ? "#22c55e" : "#ef4444", fontWeight: 600 }}>
                      {m.balance >= 0 ? "+" : ""}₹{m.balance.toLocaleString("en-IN")}
                    </td>
                    <td>
                      <div className="rate-bar-wrap">
                        <div className="rate-bar-track">
                          <div className="rate-bar" style={{ width: `${Math.max(0, Math.min(100, rate))}%`, background: rate >= 20 ? "#22c55e" : "#f59e0b" }} />
                        </div>
                        <span className="rate-label">{rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
