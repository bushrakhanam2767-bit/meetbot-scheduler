import type {
  User,
  Availability,
  Meeting,
  Task,
  DashboardStats,
  LoginCredentials,
  RegisterData,
  CreateMeeting,
  SuggestSlotsBody,
  Slot,
  PatchTaskBody,
  CreateAvailability,
  PaginatedResponse,
  ClashError,
} from "@/types";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

type PaginatedOptions = {
  page?: number;
  page_size?: number;
  search?: string;
};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

const MOCK_USER: User = {
  id: 1,
  email: "manager@meetbot.dev",
  first_name: "MeetBot",
  last_name: "Manager",
  role: "MANAGER",
  timezone: TZ,
};

const mockUsers: User[] = [
  MOCK_USER,
  { id: 2, email: "alice@meetbot.dev", first_name: "Alice", last_name: "Engineer", role: "EMPLOYEE", timezone: TZ },
  { id: 3, email: "bob@meetbot.dev", first_name: "Bob", last_name: "Designer", role: "EMPLOYEE", timezone: TZ },
  { id: 4, email: "carol@meetbot.dev", first_name: "Carol", last_name: "Lead", role: "MANAGER", timezone: TZ },
];

let mockAvailability: Availability[] = [
  { id: 1, day_of_week: 1, start_time: "09:00", end_time: "12:00" },
  { id: 2, day_of_week: 1, start_time: "14:00", end_time: "18:00" },
  { id: 3, day_of_week: 2, start_time: "09:00", end_time: "12:00" },
  { id: 4, day_of_week: 2, start_time: "14:00", end_time: "18:00" },
  { id: 5, day_of_week: 3, start_time: "10:00", end_time: "16:00" },
];

let nextAvailId = 6;

let mockMeetings: Meeting[] = [
  {
    id: 1,
    title: "Sprint Planning",
    duration_minutes: 60,
    organizer: MOCK_USER,
    participants: [
      { user: MOCK_USER, response: "ACCEPTED" },
      { user: mockUsers[1], response: "ACCEPTED" },
      { user: mockUsers[2], response: "PENDING" },
    ],
    range_start: dayjs.utc().startOf("day").add(1, "day").toISOString(),
    range_end: dayjs.utc().startOf("day").add(1, "day").add(2, "hour").toISOString(),
    start: dayjs.utc().startOf("day").add(1, "day").add(9, "hour").toISOString(),
    end: dayjs.utc().startOf("day").add(1, "day").add(10, "hour").toISOString(),
    status: "SCHEDULED",
    notes: "",
    created_at: dayjs.utc().subtract(2, "day").toISOString(),
  },
  {
    id: 2,
    title: "Design Review",
    duration_minutes: 45,
    organizer: mockUsers[1],
    participants: [
      { user: mockUsers[1], response: "ACCEPTED" },
      { user: MOCK_USER, response: "PENDING" },
    ],
    range_start: dayjs.utc().startOf("day").add(2, "day").toISOString(),
    range_end: dayjs.utc().startOf("day").add(2, "day").add(3, "hour").toISOString(),
    start: null,
    end: null,
    status: "DRAFT",
    notes: "",
    created_at: dayjs.utc().subtract(1, "day").toISOString(),
  },
];

let nextMeetingId = 3;

let mockTasks: Task[] = [
  {
    id: 1,
    title: "Update API docs",
    status: "TODO",
    assignee: mockUsers[1],
    meeting: { id: 1, title: "Sprint Planning" },
    due_date: dayjs.utc().add(2, "day").format("YYYY-MM-DD"),
    created_at: dayjs.utc().subtract(1, "day").toISOString(),
  },
  {
    id: 2,
    title: "Review mockups",
    status: "IN_PROGRESS",
    assignee: MOCK_USER,
    meeting: null,
    due_date: dayjs.utc().add(1, "day").format("YYYY-MM-DD"),
    created_at: dayjs.utc().toISOString(),
  },
];

let nextTaskId = 3;

function paginate<T>(items: T[], page = 1, page_size = 20): PaginatedResponse<T> {
  const start = (page - 1) * page_size;
  const end = start + page_size;
  const results = items.slice(start, end);
  return {
    count: items.length,
    next: end < items.length ? `?page=${page + 1}&page_size=${page_size}` : null,
    previous: start > 0 ? `?page=${page - 1}&page_size=${page_size}` : null,
    results,
  };
}

export const mockApi = {
  async authRegister(data: RegisterData) {
    await delay(400);
    const exists = mockUsers.find((u) => u.email === data.email);
    if (exists) throw { response: { status: 400, data: { detail: "Email already registered" } } };
    const user: User = {
      id: mockUsers.length + 1,
      email: data.email,
      first_name: data.first_name,
      last_name: data.last_name,
      role: data.role,
      timezone: data.timezone,
    };
    mockUsers.push(user);
    const tokens: { access: string; refresh: string } = { access: "mock-access", refresh: "mock-refresh" };
    return { user, tokens };
  },

  async authLogin(data: LoginCredentials) {
    await delay(400);
    if (data.email === "manager@meetbot.dev" && data.password === "Demo@12345") {
      return { user: MOCK_USER, tokens: { access: "mock-access", refresh: "mock-refresh" } };
    }
    const user = mockUsers.find((u) => u.email === data.email);
    if (!user) throw { response: { status: 400, data: { detail: "Invalid credentials" } } };
    return { user, tokens: { access: "mock-access", refresh: "mock-refresh" } };
  },

  async authRefresh() {
    await delay(200);
    return { access: "mock-access" };
  },

  async authMe() {
    await delay(200);
    return MOCK_USER;
  },

  async getUsers(params?: PaginatedOptions) {
    await delay(200);
    let items = [...mockUsers];
    if (params?.search) {
      const q = params.search.toLowerCase();
      items = items.filter((u) => u.email.toLowerCase().includes(q) || u.first_name.toLowerCase().includes(q));
    }
    return paginate(items, params?.page, params?.page_size);
  },

  async getAvailability() {
    await delay(200);
    return mockAvailability;
  },

  async createAvailability(data: CreateAvailability) {
    await delay(300);
    const avail: Availability = { id: nextAvailId++, ...data };
    mockAvailability.push(avail);
    return avail;
  },

  async deleteAvailability(id: number) {
    await delay(300);
    mockAvailability = mockAvailability.filter((a) => a.id !== id);
    return {};
  },

  async getMeetings(params?: PaginatedOptions & { status?: string; start_after?: string; start_before?: string; ordering?: string }) {
    await delay(300);
    let items = [...mockMeetings];
    if (params?.status) items = items.filter((m) => m.status === params.status);
    if (params?.search) {
      const q = params.search.toLowerCase();
      items = items.filter((m) => m.title.toLowerCase().includes(q));
    }
    return paginate(items, params?.page, params?.page_size);
  },

  async getMeeting(id: number) {
    await delay(200);
    const m = mockMeetings.find((x) => x.id === id);
    if (!m) throw { response: { status: 404, data: { detail: "Meeting not found" } } };
    return m;
  },

  async createMeeting(data: CreateMeeting) {
    await delay(400);
    const meeting: Meeting = {
      id: nextMeetingId++,
      title: data.title,
      duration_minutes: data.duration_minutes,
      organizer: MOCK_USER,
      participants: data.participant_ids.map((pid) => {
        const u = mockUsers.find((x) => x.id === pid);
        return { user: u || MOCK_USER, response: "PENDING" };
      }),
      range_start: data.range_start,
      range_end: data.range_end,
      start: null,
      end: null,
      status: "DRAFT",
      notes: "",
      created_at: dayjs.utc().toISOString(),
    };
    mockMeetings.push(meeting);
    return meeting;
  },

  async patchMeeting(id: number, data: { title?: string; status?: string }) {
    await delay(300);
    const m = mockMeetings.find((x) => x.id === id);
    if (!m) throw { response: { status: 404, data: { detail: "Meeting not found" } } };
    if (data.title) m.title = data.title;
    if (data.status) m.status = data.status as Meeting["status"];
    return m;
  },

  async deleteMeeting(id: number) {
    await delay(300);
    mockMeetings = mockMeetings.filter((m) => m.id !== id);
    return {};
  },

  async suggestSlots(body: SuggestSlotsBody) {
    await delay(500);
    const rangeStart = dayjs.utc(body.range_start);
    const rangeEnd = dayjs.utc(body.range_end);
    const slots: Slot[] = [];
    let d = rangeStart.startOf("day");
    while (d.isBefore(rangeEnd)) {
      const dow = (d.day() + 6) % 7;
      const dayAvail = mockAvailability.filter((a) => a.day_of_week === dow);
      for (const av of dayAvail) {
        const [sh, sm] = av.start_time.split(":").map(Number);
        const [eh, em] = av.end_time.split(":").map(Number);
        let t = d.clone().tz(TZ).startOf("day").add(sh, "hour").add(sm, "minute");
        const endT = d.clone().tz(TZ).startOf("day").add(eh, "hour").add(em, "minute");
        while (t.isBefore(endT)) {
          const slotStart = t.clone();
          const slotEnd = t.clone().add(body.duration_minutes, "m");
          if (slotEnd.isAfter(rangeEnd)) break;
          slots.push({ start: slotStart.toISOString(), end: slotEnd.toISOString() });
          t = t.add(15, "m");
        }
      }
      d = d.add(1, "day");
    }
    return slots.slice(0, 5);
  },

  async scheduleMeeting(id: number, body: { start: string }) {
    await delay(400);
    const m = mockMeetings.find((x) => x.id === id);
    if (!m) throw { response: { status: 404, data: { detail: "Meeting not found" } } };
    const start = dayjs.utc(body.start);
    const end = start.clone().add(m.duration_minutes, "m");
    const clash = Math.random() < 0.3;
    if (clash) {
      const err: ClashError = {
        detail: "Time slot conflicts with another meeting",
        code: "clash",
        conflicts: [{ user_id: 2, start: body.start, end: end.toISOString() }],
      };
      throw { response: { status: 409, data: err } };
    }
    m.start = start.toISOString();
    m.end = end.toISOString();
    m.status = "SCHEDULED";
    return m;
  },

  async respondMeeting(id: number, body: { response: "ACCEPTED" | "DECLINED" }) {
    await delay(300);
    const m = mockMeetings.find((x) => x.id === id);
    if (!m) throw { response: { status: 404, data: { detail: "Meeting not found" } } };
    const p = m.participants.find((x) => x.user.id === MOCK_USER.id);
    if (p) p.response = body.response;
    return m;
  },

  async addNotes(id: number, body: { notes: string }) {
    await delay(300);
    const m = mockMeetings.find((x) => x.id === id);
    if (!m) throw { response: { status: 404, data: { detail: "Meeting not found" } } };
    m.notes = body.notes;
    m.status = "COMPLETED";
    const task: Task = {
      id: nextTaskId++,
      title: `Follow up: ${m.title}`,
      status: "TODO",
      assignee: MOCK_USER,
      meeting: { id: m.id, title: m.title },
      due_date: dayjs.utc().add(1, "day").format("YYYY-MM-DD"),
      created_at: dayjs.utc().toISOString(),
    };
    mockTasks.push(task);
    return [task];
  },

  async getTasks(params?: PaginatedOptions & { status?: string; assignee?: number; meeting?: number }) {
    await delay(200);
    let items = [...mockTasks];
    if (params?.status) items = items.filter((t) => t.status === params.status);
    if (params?.search) {
      const q = params.search.toLowerCase();
      items = items.filter((t) => t.title.toLowerCase().includes(q));
    }
    return paginate(items, params?.page, params?.page_size);
  },

  async patchTask(id: number, body: PatchTaskBody) {
    await delay(300);
    const t = mockTasks.find((x) => x.id === id);
    if (!t) throw { response: { status: 404, data: { detail: "Task not found" } } };
    if (body.status) t.status = body.status;
    if (body.title) t.title = body.title;
    if (body.assignee_id !== undefined) t.assignee = mockUsers.find((u) => u.id === body.assignee_id) || null;
    if (body.due_date !== undefined) t.due_date = body.due_date;
    return t;
  },

  async getDashboardStats() {
    await delay(300);
    const stats: DashboardStats = {
      upcoming_meetings: 2,
      pending_tasks: 2,
      accept_rate: 75,
      meetings_per_day: [
        { date: dayjs.utc().subtract(3, "day").format("YYYY-MM-DD"), count: 1 },
        { date: dayjs.utc().subtract(2, "day").format("YYYY-MM-DD"), count: 2 },
        { date: dayjs.utc().subtract(1, "day").format("YYYY-MM-DD"), count: 0 },
        { date: dayjs.utc().format("YYYY-MM-DD"), count: 1 },
        { date: dayjs.utc().add(1, "day").format("YYYY-MM-DD"), count: 2 },
        { date: dayjs.utc().add(2, "day").format("YYYY-MM-DD"), count: 1 },
        { date: dayjs.utc().add(3, "day").format("YYYY-MM-DD"), count: 0 },
      ],
      task_status: { TODO: 2, IN_PROGRESS: 1, DONE: 0 },
    };
    return stats;
  },
};