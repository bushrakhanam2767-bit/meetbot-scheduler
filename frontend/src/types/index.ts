export type Role = "MANAGER" | "EMPLOYEE";

export type User = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  timezone: string;
};

export type Availability = {
  id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export type Participant = {
  user: User;
  response: "PENDING" | "ACCEPTED" | "DECLINED";
};

export type MeetingStatus = "DRAFT" | "SCHEDULED" | "COMPLETED" | "CANCELLED";

export type Meeting = {
  id: number;
  title: string;
  duration_minutes: number;
  organizer: User;
  participants: Participant[];
  range_start: string;
  range_end: string;
  start: string | null;
  end: string | null;
  status: MeetingStatus;
  notes: string;
  created_at: string;
};

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export type Task = {
  id: number;
  title: string;
  status: TaskStatus;
  assignee: User | null;
  meeting: { id: number; title: string } | null;
  due_date: string | null;
  created_at: string;
};

export type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type DashboardStats = {
  upcoming_meetings: number;
  pending_tasks: number;
  accept_rate: number;
  meetings_per_day: Array<{ date: string; count: number }>;
  task_status: { TODO: number; IN_PROGRESS: number; DONE: number };
};

export type AuthTokens = {
  access: string;
  refresh: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type RegisterData = {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Role;
  timezone: string;
};

export type CreateMeeting = {
  title: string;
  duration_minutes: number;
  participant_ids: number[];
  range_start: string;
  range_end: string;
};

export type SuggestSlotsBody = {
  participant_ids: number[];
  duration_minutes: number;
  range_start: string;
  range_end: string;
};

export type Slot = {
  start: string;
  end: string;
};

export type ApiError = {
  detail?: string;
  [key: string]: string | string[] | undefined;
};

export type ClashError = {
  detail: string;
  code: "clash";
  conflicts: Array<{ user_id: number; start: string; end: string }>;
};

export type ScheduleBody = {
  start: string;
};

export type RespondBody = {
  response: "ACCEPTED" | "DECLINED";
};

export type NotesBody = {
  notes: string;
};

export type PatchTaskBody = {
  status?: TaskStatus;
  title?: string;
  assignee_id?: number | null;
  due_date?: string | null;
};

export type CreateAvailability = {
  day_of_week: number;
  start_time: string;
  end_time: string;
};