import React from "react";
import { AppProvider, useApp } from "./context/AppContext";
import Sidebar from "./components/Sidebar";
import SummaryCards from "./components/SummaryCards";
import BarChart from "./components/BarChart";
import DonutChart from "./components/DonutChart";
import Transactions from "./components/Transactions";
import Insights from "./components/Insights";
import "./App.css";

function Dashboard() {
  return (
    <div className="dashboard-content">
      <SummaryCards />
      <div className="charts-row">
        <BarChart />
        <DonutChart />
      </div>
    </div>
  );
}

function AppInner() {
  const { state } = useApp();
  const { activeTab, darkMode } = state;

  const pageTitles = {
    dashboard: { title: "Dashboard", sub: "Your financial overview at a glance" },
    transactions: { title: "Transactions", sub: "All your income and expenses" },
    insights: { title: "Insights", sub: "Patterns and observations from your data" },
  };
  const { title, sub } = pageTitles[activeTab];

  return (
    <div className={`app-root ${darkMode ? "dark" : "light"}`}>
      <Sidebar />
      <main className="main-content">
        <header className="page-header">
          <div>
            <h1 className="page-title">{title}</h1>
            <p className="page-sub">{sub}</p>
          </div>
          <div className="header-right">
            <div className="date-chip">
              {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>
        </header>

        <div className="page-body">
          {activeTab === "dashboard" && <Dashboard />}
          {activeTab === "transactions" && <Transactions />}
          {activeTab === "insights" && <Insights />}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
