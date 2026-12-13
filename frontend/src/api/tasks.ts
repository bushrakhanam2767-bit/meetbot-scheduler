import { client, USE_MOCK } from "./client";
import { mockApi } from "@/mock";
import type { Task, PatchTaskBody, PaginatedResponse } from "@/types";

export const tasksApi = {
  async list(params?: { page?: number; page_size?: number; search?: string; status?: string; assignee?: number; meeting?: number }): Promise<PaginatedResponse<Task>> {
    if (USE_MOCK) {
      return mockApi.getTasks(params);
    }
    const { data } = await client.get<PaginatedResponse<Task>>("/tasks/", { params });
    return data;
  },
  async patch(id: number, body: PatchTaskBody): Promise<Task> {
    if (USE_MOCK) {
      return mockApi.patchTask(id, body);
    }
    const { data } = await client.patch<Task>(`/tasks/${id}/`, body);
    return data;
  },
};