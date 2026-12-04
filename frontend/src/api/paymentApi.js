import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";

export const fetchTransactions = async () => (await axios.get(`${BASE_URL}/transactions`)).data;
export const fetchTelemetry = async () => (await axios.get(`${BASE_URL}/telemetry`)).data;
export const submitTransaction = async (data) => (await axios.post(`${BASE_URL}/transactions`, data)).data;
export const updateTxnStatus = async (id, status) =>
  (await axios.patch(`${BASE_URL}/transactions/${id}/status?status=${status}`)).data;
export const deleteTransaction = async (id) => axios.delete(`${BASE_URL}/transactions/${id}`);
