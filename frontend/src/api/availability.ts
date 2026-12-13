import { client, USE_MOCK } from "./client";
import { mockApi } from "@/mock";
import type { Availability, CreateAvailability, PaginatedResponse } from "@/types";

export const availabilityApi = {
  async list(): Promise<Availability[]> {
    if (USE_MOCK) {
      return mockApi.getAvailability();
    }
    const { data } = await client.get<PaginatedResponse<Availability>>("/availability/");
    return data.results;
  },
  async create(data: CreateAvailability): Promise<Availability> {
    if (USE_MOCK) {
      return mockApi.createAvailability(data);
    }
    const { data: res } = await client.post<Availability>("/availability/", data);
    return res;
  },
  async remove(id: number): Promise<void> {
    if (USE_MOCK) {
      await mockApi.deleteAvailability(id);
      return;
    }
    await client.delete(`/availability/${id}/`);
  },
};