import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";
const SESSION_KEY = "pg_active_session";
const ACCOUNTS_KEY = "pg_registered_accounts";

const DEFAULT_ACCOUNTS = [
  {
    name: "Owner Admin",
    email: "owner@vaultpulse.in",
    role: "ADMIN",
    roomNumber: "Admin-Desk",
    bedCode: "HQ",
  },
  {
    name: "Rohan Deshmukh",
    email: "rohan@resident.in",
    role: "CUSTOMER",
    roomNumber: "101",
    bedCode: "Bed-A",
  },
];

export function getAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) {}
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
  return DEFAULT_ACCOUNTS;
}

export function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return null;
}

export function loginAccount({ email, name, role = "CUSTOMER", roomNumber = "101", bedCode = "Bed-A" }) {
  const cleanEmail = (email || "").trim().toLowerCase();
  const accounts = getAccounts();
  let found = accounts.find((a) => a.email === cleanEmail);
  const resolvedRole = found ? found.role : (role === "ADMIN" ? "ADMIN" : "CUSTOMER");
  const resolvedName = (name && name.trim()) || (found && found.name) || cleanEmail.split("@")[0] || "Member";

  const session = {
    name: resolvedName,
    email: cleanEmail,
    role: resolvedRole,
    roomNumber: (found && found.roomNumber) || roomNumber || "101",
    bedCode: (found && found.bedCode) || bedCode || "Bed-A",
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function signupAccount({ name, email, role = "CUSTOMER", roomNumber = "102", bedCode = "Bed-A" }) {
  const cleanEmail = (email || "").trim().toLowerCase();
  const cleanName = (name && name.trim()) || cleanEmail.split("@")[0] || "New Member";
  const normalizedRole = role === "ADMIN" ? "ADMIN" : "CUSTOMER";
  const newAcc = {
    name: cleanName,
    email: cleanEmail,
    role: normalizedRole,
    roomNumber: normalizedRole === "ADMIN" ? "Admin-Desk" : (roomNumber || "102"),
    bedCode: normalizedRole === "ADMIN" ? "HQ" : (bedCode || "Bed-A"),
  };
  const accounts = getAccounts().filter((a) => a.email !== cleanEmail);
  accounts.push(newAcc);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  localStorage.setItem(SESSION_KEY, JSON.stringify(newAcc));
  return newAcc;
}

export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY);
}

const pgClient = axios.create({ baseURL: `${BASE_URL}/pg` });

export const fetchPgUnits = async () => (await pgClient.get("/units")).data;
export const addPgUnit = async (data) => (await pgClient.post("/units", data)).data;
export const updatePgUnit = async (id, data) => (await pgClient.put(`/units/${id}`, data)).data;
export const deletePgUnit = async (id) => pgClient.delete(`/units/${id}`);
export const payUnitRent = async (id, payload) => (await pgClient.post(`/units/${id}/pay-rent`, payload)).data;
export const requestUnitLeave = async (id, payload) => (await pgClient.post(`/units/${id}/leave-request`, payload)).data;

export const fetchPgMessages = async () => (await pgClient.get("/messages")).data;
export const sendPgMessage = async (data) => (await pgClient.post("/messages", data)).data;
export const resolvePgMessage = async (id, adminReply) =>
  (await pgClient.patch(`/messages/${id}/resolve`, { adminReply })).data;

export const fetchPgSummary = async () => (await pgClient.get("/summary")).data;
