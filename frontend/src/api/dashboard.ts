import { client, USE_MOCK } from "./client";
import { mockApi } from "@/mock";
import type { DashboardStats } from "@/types";

export const dashboardApi = {
  async getStats(): Promise<DashboardStats> {
    if (USE_MOCK) {
      return mockApi.getDashboardStats();
    }
    const { data } = await client.get<DashboardStats>("/dashboard/stats/");
    return data;
  },
};