import { apiRequest } from "@/lib/api/client";
import type { LoginInput, RegisterInput } from "../schemas/auth.schema";
import type { AuthResponse } from "../types/auth.types";

export const authApi = {
  register: (input: RegisterInput) => apiRequest<AuthResponse>("/auth/register", { method: "POST", body: input }),
  login: (input: LoginInput) => apiRequest<AuthResponse>("/auth/login", { method: "POST", body: input }),
  logout: () => apiRequest<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  me: () => apiRequest<AuthResponse>("/auth/me"),
};