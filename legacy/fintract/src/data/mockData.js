export const CATEGORIES = [
  "Food & Dining",
  "Transport",
  "Shopping",
  "Entertainment",
  "Healthcare",
  "Utilities",
  "Rent",
  "Salary",
  "Freelance",
  "Investment",
];

export const CATEGORY_COLORS = {
  "Food & Dining": "#e07b54",
  Transport: "#5b8dee",
  Shopping: "#a855f7",
  Entertainment: "#ec4899",
  Healthcare: "#10b981",
  Utilities: "#f59e0b",
  Rent: "#ef4444",
  Salary: "#22c55e",
  Freelance: "#06b6d4",
  Investment: "#8b5cf6",
};

export const generateTransactions = () => {
  const transactions = [
    { id: 1, date: "2025-04-01", description: "Monthly Salary", amount: 85000, category: "Salary", type: "income" },
    { id: 2, date: "2025-04-02", description: "Swiggy Order", amount: 450, category: "Food & Dining", type: "expense" },
    { id: 3, date: "2025-04-03", description: "Metro Card Recharge", amount: 500, category: "Transport", type: "expense" },
    { id: 4, date: "2025-04-04", description: "Amazon Purchase", amount: 2300, category: "Shopping", type: "expense" },
    { id: 5, date: "2025-04-05", description: "Netflix Subscription", amount: 649, category: "Entertainment", type: "expense" },
    { id: 6, date: "2025-04-06", description: "Apollo Pharmacy", amount: 860, category: "Healthcare", type: "expense" },
    { id: 7, date: "2025-04-07", description: "Electricity Bill", amount: 1200, category: "Utilities", type: "expense" },
    { id: 8, date: "2025-04-08", description: "House Rent", amount: 18000, category: "Rent", type: "expense" },
    { id: 9, date: "2025-04-09", description: "Freelance Project", amount: 25000, category: "Freelance", type: "income" },
    { id: 10, date: "2025-04-10", description: "Zomato Order", amount: 380, category: "Food & Dining", type: "expense" },
    { id: 11, date: "2025-04-11", description: "Ola Cab", amount: 220, category: "Transport", type: "expense" },
    { id: 12, date: "2025-04-12", description: "Myntra Shopping", amount: 3200, category: "Shopping", type: "expense" },
    { id: 13, date: "2025-04-13", description: "Movie Tickets", amount: 700, category: "Entertainment", type: "expense" },
    { id: 14, date: "2025-04-14", description: "Doctor Visit", amount: 500, category: "Healthcare", type: "expense" },
    { id: 15, date: "2025-04-15", description: "Water Bill", amount: 350, category: "Utilities", type: "expense" },
    { id: 16, date: "2025-04-16", description: "SIP Investment", amount: 10000, category: "Investment", type: "expense" },
    { id: 17, date: "2025-04-17", description: "Grocery - BigBasket", amount: 1800, category: "Food & Dining", type: "expense" },
    { id: 18, date: "2025-04-18", description: "Petrol", amount: 900, category: "Transport", type: "expense" },
    { id: 19, date: "2025-04-19", description: "Dividend Income", amount: 3500, category: "Investment", type: "income" },
    { id: 20, date: "2025-04-20", description: "Spotify Premium", amount: 119, category: "Entertainment", type: "expense" },
    { id: 21, date: "2025-03-01", description: "Monthly Salary", amount: 85000, category: "Salary", type: "income" },
    { id: 22, date: "2025-03-05", description: "Swiggy Order", amount: 620, category: "Food & Dining", type: "expense" },
    { id: 23, date: "2025-03-08", description: "House Rent", amount: 18000, category: "Rent", type: "expense" },
    { id: 24, date: "2025-03-10", description: "Freelance Project", amount: 15000, category: "Freelance", type: "income" },
    { id: 25, date: "2025-03-12", description: "Amazon Purchase", amount: 4500, category: "Shopping", type: "expense" },
    { id: 26, date: "2025-03-15", description: "Electricity Bill", amount: 980, category: "Utilities", type: "expense" },
    { id: 27, date: "2025-03-18", description: "Metro Card", amount: 500, category: "Transport", type: "expense" },
    { id: 28, date: "2025-03-20", description: "SIP Investment", amount: 10000, category: "Investment", type: "expense" },
    { id: 29, date: "2025-03-22", description: "Dinner Out", amount: 1800, category: "Food & Dining", type: "expense" },
    { id: 30, date: "2025-03-25", description: "Netflix", amount: 649, category: "Entertainment", type: "expense" },
    { id: 31, date: "2025-02-01", description: "Monthly Salary", amount: 85000, category: "Salary", type: "income" },
    { id: 32, date: "2025-02-03", description: "House Rent", amount: 18000, category: "Rent", type: "expense" },
    { id: 33, date: "2025-02-07", description: "Grocery Shopping", amount: 2100, category: "Food & Dining", type: "expense" },
    { id: 34, date: "2025-02-10", description: "Freelance Income", amount: 30000, category: "Freelance", type: "income" },
    { id: 35, date: "2025-02-14", description: "Valentine Dinner", amount: 3200, category: "Food & Dining", type: "expense" },
    { id: 36, date: "2025-02-16", description: "Clothing Haul", amount: 5500, category: "Shopping", type: "expense" },
    { id: 37, date: "2025-02-18", description: "Electricity Bill", amount: 1100, category: "Utilities", type: "expense" },
    { id: 38, date: "2025-02-20", description: "SIP Investment", amount: 10000, category: "Investment", type: "expense" },
    { id: 39, date: "2025-02-22", description: "Dividend", amount: 2800, category: "Investment", type: "income" },
    { id: 40, date: "2025-02-25", description: "Ola Cabs", amount: 680, category: "Transport", type: "expense" },
  ];
  return transactions;
};

export const getMonthlyData = (transactions) => {
  const months = {};
  transactions.forEach((t) => {
    const month = t.date.substring(0, 7);
    if (!months[month]) months[month] = { income: 0, expense: 0 };
    if (t.type === "income") months[month].income += t.amount;
    else months[month].expense += t.amount;
  });
  return Object.entries(months)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      label: new Date(month + "-01").toLocaleString("default", { month: "short", year: "2-digit" }),
      ...data,
      balance: data.income - data.expense,
    }));
};

export const getCategorySpending = (transactions) => {
  const cats = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      cats[t.category] = (cats[t.category] || 0) + t.amount;
    });
  return Object.entries(cats)
    .map(([name, amount]) => ({ name, amount, color: CATEGORY_COLORS[name] || "#888" }))
    .sort((a, b) => b.amount - a.amount);
};
