import type { LoginCredentials, RegisterData, User } from "@/types";
import { client, USE_MOCK, setTokens } from "./client";
import { mockApi } from "@/mock";

type AuthResult = { user: User; tokens: { access: string; refresh: string } };

export const authApi = {
  async login(data: LoginCredentials): Promise<AuthResult> {
    if (USE_MOCK) {
      const res = await mockApi.authLogin(data);
      return res;
    }
    const { data: res } = await client.post<{ access: string; refresh: string }>("/auth/login/", data);
    setTokens(res.access, res.refresh);
    const { data: user } = await client.get<User>("/auth/me/");
    return { user, tokens: res };
  },

  async register(data: RegisterData): Promise<User> {
    if (USE_MOCK) {
      const res = await mockApi.authRegister(data);
      return res.user;
    }
    const { data: user } = await client.post<User>("/auth/register/", data);
    return user;
  },

  async refresh(): Promise<{ access: string }> {
    if (USE_MOCK) {
      const res = await mockApi.authRefresh();
      return res;
    }
    const refresh = localStorage.getItem("refresh_token");
    const { data: res } = await client.post<{ access: string }>("/auth/refresh/", { refresh });
    return res;
  },

  async me(): Promise<User> {
    if (USE_MOCK) {
      const res = await mockApi.authMe();
      return res;
    }
    const { data: res } = await client.get<User>("/auth/me/");
    return res;
  },
};
