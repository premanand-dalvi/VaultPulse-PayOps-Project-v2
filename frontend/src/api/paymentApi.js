import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";
const SESSION_KEY = "pg_active_session_v3";

export function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return null;
}

export function setActiveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY);
}

const pgClient = axios.create({ baseURL: `${BASE_URL}/pg` });

export const ownerLoginApi = async (payload) => (await pgClient.post("/auth/owner-login", payload)).data;
export const customerLoginApi = async (payload) => (await pgClient.post("/auth/customer-login", payload)).data;

export const fetchResidents = async () => (await pgClient.get("/residents")).data;
export const addResident = async (data) => (await pgClient.post("/residents", data)).data;
export const removeResident = async (id) => pgClient.delete(`/residents/${id}`);

export const fetchAnnouncements = async () => (await pgClient.get("/announcements")).data;
export const createAnnouncement = async (data) => (await pgClient.post("/announcements", data)).data;
export const deleteAnnouncement = async (id) => pgClient.delete(`/announcements/${id}`);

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
