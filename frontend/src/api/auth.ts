import { api } from "./client";
export async function register(email: string, password: string) {
  const res = await api.post("/register", { email, password });
  return res.data as { id: number; email: string };
}
export async function login(email: string, password: string) {
  const res = await api.post("/login", { email, password });
  return res.data as { token: string };
}
