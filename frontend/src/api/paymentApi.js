import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";
const WS_KEY = "vaultpulse_workspace_id";
const PROFILE_KEY = "vaultpulse_user_profile";
const USERS_KEY = "vaultpulse_registered_users";

function generateWorkspaceId(prefix = "ws") {
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}

export function getWorkspaceId() {
  let ws = localStorage.getItem(WS_KEY);
  if (!ws) {
    ws = generateWorkspaceId("guest");
    localStorage.setItem(WS_KEY, ws);
  }
  return ws;
}

export function getUserProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const ws = getWorkspaceId();
  const defaultProfile = {
    name: "Guest Operator",
    email: "guest@vaultpulse.local",
    role: "PayOps Visitor",
    workspaceId: ws,
    isAuthenticated: false,
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(defaultProfile));
  return defaultProfile;
}

function getRegisteredUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  } catch (_) {
    return [];
  }
}

function saveRegisteredUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function signupUser({ name, email, role = "DevOps & PayOps Analyst" }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim() || cleanEmail.split("@")[0];
  const users = getRegisteredUsers();
  let existing = users.find((u) => u.email === cleanEmail);
  if (!existing) {
    existing = {
      name: cleanName,
      email: cleanEmail,
      role,
      workspaceId: "user_" + btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, "").slice(0, 12).toLowerCase(),
    };
    users.push(existing);
    saveRegisteredUsers(users);
  } else {
    existing.name = cleanName;
    existing.role = role;
    saveRegisteredUsers(users);
  }
  localStorage.setItem(WS_KEY, existing.workspaceId);
  const profile = { ...existing, isAuthenticated: true };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function loginUser({ email, name }) {
  const cleanEmail = email.trim().toLowerCase();
  const users = getRegisteredUsers();
  let existing = users.find((u) => u.email === cleanEmail);
  const displayName = (name && name.trim()) || (existing && existing.name) || cleanEmail.split("@")[0];
  const role = (existing && existing.role) || "PayOps Engineer";
  const ws =
    (existing && existing.workspaceId) ||
    "user_" + btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, "").slice(0, 12).toLowerCase();

  if (!existing) {
    users.push({ name: displayName, email: cleanEmail, role, workspaceId: ws });
    saveRegisteredUsers(users);
  }
  localStorage.setItem(WS_KEY, ws);
  const profile = { name: displayName, email: cleanEmail, role, workspaceId: ws, isAuthenticated: true };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function startFreshGuestSession() {
  const freshWs = generateWorkspaceId("guest");
  localStorage.setItem(WS_KEY, freshWs);
  const profile = {
    name: "Guest Operator",
    email: "guest@vaultpulse.local",
    role: "Fresh Session Visitor",
    workspaceId: freshWs,
    isAuthenticated: false,
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function logoutUser() {
  return startFreshGuestSession();
}

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers["X-Workspace-Id"] = getWorkspaceId();
  return config;
});

export const fetchTransactions = async () => (await api.get("/transactions")).data;
export const fetchTelemetry = async () => (await api.get("/telemetry")).data;
export const submitTransaction = async (data) => (await api.post("/transactions", data)).data;
export const updateTxnStatus = async (id, status) =>
  (await api.patch(`/transactions/${id}/status?status=${encodeURIComponent(status)}`)).data;
export const deleteTransaction = async (id) => api.delete(`/transactions/${id}`);
