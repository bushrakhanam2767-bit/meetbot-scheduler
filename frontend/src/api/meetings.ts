import { client, USE_MOCK } from "./client";
import { mockApi } from "@/mock";
import type { Meeting, CreateMeeting, PaginatedResponse, SuggestSlotsBody, Slot, Task } from "@/types";

export const meetingsApi = {
  async list(params?: { page?: number; page_size?: number; search?: string; status?: string }): Promise<PaginatedResponse<Meeting>> {
    if (USE_MOCK) {
      return mockApi.getMeetings(params);
    }
    const { data } = await client.get<PaginatedResponse<Meeting>>("/meetings/", { params });
    return data;
  },
  async create(data: CreateMeeting): Promise<Meeting> {
    if (USE_MOCK) {
      return mockApi.createMeeting(data);
    }
    const { data: res } = await client.post<Meeting>("/meetings/", data);
    return res;
  },
  async get(id: number): Promise<Meeting> {
    if (USE_MOCK) {
      return mockApi.getMeeting(id);
    }
    const { data } = await client.get<Meeting>(`/meetings/${id}/`);
    return data;
  },
  async patch(id: number, data: { title?: string; status?: string }): Promise<Meeting> {
    if (USE_MOCK) {
      return mockApi.patchMeeting(id, data);
    }
    const { data: res } = await client.patch<Meeting>(`/meetings/${id}/`, data);
    return res;
  },
  async remove(id: number): Promise<void> {
    if (USE_MOCK) {
      await mockApi.deleteMeeting(id);
      return;
    }
    await client.delete(`/meetings/${id}/`);
  },
  async suggestSlots(body: SuggestSlotsBody): Promise<Slot[]> {
    if (USE_MOCK) return mockApi.suggestSlots(body);
    const { data } = await client.post<Slot[]>("/meetings/suggest-slots/", body);
    return data;
  },
  async schedule(id: number, start: string): Promise<Meeting> {
    if (USE_MOCK) return mockApi.scheduleMeeting(id, { start });
    const { data } = await client.post<Meeting>(`/meetings/${id}/schedule/`, { start });
    return data;
  },
  async respond(id: number, response: "ACCEPTED" | "DECLINED"): Promise<Meeting> {
    if (USE_MOCK) return mockApi.respondMeeting(id, { response });
    const { data } = await client.post<Meeting>(`/meetings/${id}/respond/`, { response });
    return data;
  },
  async addNotes(id: number, notes: string): Promise<Task[]> {
    if (USE_MOCK) return mockApi.addNotes(id, { notes });
    const { data } = await client.post<Task[]>(`/meetings/${id}/notes/`, { notes });
    return data;
  },
};
