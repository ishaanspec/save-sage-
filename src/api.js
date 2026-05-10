const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5174";

const request = async (path, { method = "GET", body, token } = {}) => {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Request failed");
    }
    return data;
  } catch (error) {
    if (error?.message?.toLowerCase().includes("failed to fetch")) {
      throw new Error("API unavailable. Start backend at http://localhost:5174");
    }
    throw error;
  }
};

export const api = {
  signup: payload => request("/auth/signup", { method: "POST", body: payload }),
  login: payload => request("/auth/login", { method: "POST", body: payload }),
  me: token => request("/auth/me", { token }),
  cards: token => request("/cards", { token }),
  addCard: (token, payload) => request("/cards", { method: "POST", body: payload, token }),
  updateCard: (token, id, payload) => request(`/cards/${id}`, { method: "PUT", body: payload, token }),
  deleteCard: (token, id) => request(`/cards/${id}`, { method: "DELETE", token }),
  loyalty: token => request("/loyalty", { token }),
  addLoyalty: (token, payload) => request("/loyalty", { method: "POST", body: payload, token }),
  updateLoyalty: (token, id, payload) => request(`/loyalty/${id}`, { method: "PUT", body: payload, token }),
  deleteLoyalty: (token, id) => request(`/loyalty/${id}`, { method: "DELETE", token }),
  transactions: (token, category) => request(`/transactions${category ? `?category=${encodeURIComponent(category)}` : ""}`, { token }),
  addTransaction: (token, payload) => request("/transactions", { method: "POST", body: payload, token }),
  deleteTransaction: (token, id) => request(`/transactions/${id}`, { method: "DELETE", token }),
  reminders: token => request("/reminders", { token }),
  addReminder: (token, payload) => request("/reminders", { method: "POST", body: payload, token }),
  updateReminder: (token, id, payload) => request(`/reminders/${id}`, { method: "PUT", body: payload, token }),
  deleteReminder: (token, id) => request(`/reminders/${id}`, { method: "DELETE", token }),
  stats: token => request("/stats/summary", { token }),
  syncPlaid: token => request("/sync/plaid", { method: "POST", token }),
  aiOptimize: token => request("/ai/optimize", { method: "POST", token }),
  aiChat: (token, payload) => request("/ai/chat", { method: "POST", body: payload, token }),
  aiCalcTip: (token, payload) => request("/ai/calc-tip", { method: "POST", body: payload, token })
};
