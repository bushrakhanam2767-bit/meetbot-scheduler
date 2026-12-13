import { client, USE_MOCK } from "./client";
import { mockApi } from "@/mock";
import type { User, PaginatedResponse } from "@/types";

export const usersApi = {
  async me(): Promise<User> {
    if (USE_MOCK) {
      return mockApi.authMe();
    }
    const { data } = await client.get<User>("/auth/me/");
    return data;
  },
  async list(params?: { search?: string }): Promise<User[]> {
    if (USE_MOCK) {
      return mockApi.getUsers(params).then((r) => r.results);
    }
    const { data } = await client.get<PaginatedResponse<User>>("/users/", { params });
    return data.results;
  },
};
