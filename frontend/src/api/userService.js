import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";

export const fetchTransactions = async () => (await axios.get(`${BASE_URL}/users`)).data;
export const fetchTelemetry = async () => (await axios.get(`${BASE_URL}/stats`)).data;
export const submitTransaction = async (data) => (await axios.post(`${BASE_URL}/register`, data)).data;
export const updateTxnStatus = async (id, status) =>
  (await axios.patch(`${BASE_URL}/users/${id}/status?status=${status}`)).data;
export const deleteTransaction = async (id) => axios.delete(`${BASE_URL}/users/${id}`);
