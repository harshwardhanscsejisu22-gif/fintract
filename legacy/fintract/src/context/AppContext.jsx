import React, { createContext, useContext, useReducer } from "react";
import { generateTransactions } from "../data/mockData";

const AppContext = createContext();

const initialState = {
  transactions: generateTransactions(),
  role: "viewer",
  filters: { type: "all", category: "all", search: "" },
  sortBy: "date",
  sortDir: "desc",
  activeTab: "dashboard",
  darkMode: false,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_ROLE":
      return { ...state, role: action.payload };
    case "SET_FILTER":
      return { ...state, filters: { ...state.filters, ...action.payload } };
    case "SET_SORT":
      return {
        ...state,
        sortBy: action.payload.sortBy,
        sortDir:
          state.sortBy === action.payload.sortBy && state.sortDir === "asc"
            ? "desc"
            : "asc",
      };
    case "SET_TAB":
      return { ...state, activeTab: action.payload };
    case "TOGGLE_DARK":
      return { ...state, darkMode: !state.darkMode };
    case "ADD_TRANSACTION":
      return {
        ...state,
        transactions: [
          { ...action.payload, id: Date.now() },
          ...state.transactions,
        ],
      };
    case "DELETE_TRANSACTION":
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.payload),
      };
    case "EDIT_TRANSACTION":
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.id === action.payload.id ? { ...t, ...action.payload } : t
        ),
      };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
