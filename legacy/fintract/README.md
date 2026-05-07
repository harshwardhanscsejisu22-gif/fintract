# Fintrack – Finance Dashboard

A clean, interactive finance dashboard built with React. Tracks income, expenses, spending patterns, and provides actionable insights.

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:5173`

## Features

### Dashboard
- Summary cards: Net Balance, Total Income, Total Expenses, Savings Rate
- Monthly bar chart (Income vs Expenses)
- Spending breakdown donut chart with hover interactions

### Transactions
- Full list with date, description, category, type, amount
- Search by description or category
- Filter by type (income/expense) and category
- Sort by date, amount, or description (click column headers)

### Insights
- Top spending category
- Month-on-month expense change (%)
- Overall savings rate with benchmark
- Average monthly spend
- Monthly comparison table with visual savings rate bars

### Role-Based UI
Switch roles via the sidebar dropdown:
- **Viewer** – read-only access, no edit controls shown
- **Admin** – can add, edit, and delete transactions

### UX Details
- Dark mode toggle
- Responsive layout (mobile bottom nav, tablet/desktop sidebar)
- Hover tooltips on charts
- Empty state handling
- Modal form with validation

## Stack
- React 18 with hooks
- `useReducer` + Context API for state management
- Pure CSS (no UI library) with CSS custom properties for theming
- Custom SVG charts (no charting library dependency)
- DM Sans + DM Mono fonts

## Structure
```
src/
  components/
    SummaryCards.jsx   – KPI cards
    BarChart.jsx       – Monthly overview
    DonutChart.jsx     – Category breakdown
    Transactions.jsx   – Table with CRUD (admin)
    Insights.jsx       – Observations & monthly table
    Sidebar.jsx        – Nav, role switcher, dark mode
  context/
    AppContext.jsx      – Global state (useReducer)
  data/
    mockData.js        – Transactions & helpers
  App.jsx
  App.css
```
