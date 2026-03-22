import axios from "axios";
import { getStoredToken } from "../state/AuthContext";
const baseURL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api";
export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" }
});
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
