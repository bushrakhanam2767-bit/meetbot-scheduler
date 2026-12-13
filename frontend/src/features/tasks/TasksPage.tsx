import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, CardContent, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { tasksApi } from "@/api/tasks";
import { usersApi } from "@/api/users";
import { meetingsApi } from "@/api/meetings";
import { useAppSelector } from "@/hooks";
import type { Task, TaskStatus, User } from "@/types";

const statuses: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];
export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [editableMeetingIds, setEditableMeetingIds] = useState<number[]>([]);
  const [editing, setEditing] = useState<Task | null>(null);
  const [editForm, setEditForm] = useState({ title: "", status: "TODO" as TaskStatus, assignee_id: "", due_date: "" });
  const currentUser = useAppSelector((state) => state.auth.user);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); try { const [response, people, meetings] = await Promise.all([tasksApi.list({ page_size: 100, status: status || undefined, search: search || undefined }), usersApi.list(), meetingsApi.list({ page_size: 100 })]); setTasks(response.results); setUsers(people); setEditableMeetingIds(meetings.results.filter((meeting) => meeting.organizer.id === currentUser?.id).map((meeting) => meeting.id)); setError(""); } catch (e: any) { setError(e.response?.data?.detail || "Could not load tasks."); } finally { setLoading(false); } }, [status, search, currentUser?.id]);
  useEffect(() => { load(); }, [load]);
  const update = async (task: Task, next: TaskStatus) => { try { await tasksApi.patch(task.id, { status: next }); await load(); } catch (e: any) { setError(e.response?.data?.detail || "Could not update task."); } };
  const canEdit = (task: Task) => currentUser?.role === "MANAGER" || Boolean(task.meeting && editableMeetingIds.includes(task.meeting.id));
  const openEditor = (task: Task) => { setEditing(task); setEditForm({ title: task.title, status: task.status, assignee_id: task.assignee ? String(task.assignee.id) : "", due_date: task.due_date || "" }); };
  const saveTask = async () => { if (!editing) return; try { await tasksApi.patch(editing.id, { title: editForm.title, status: editForm.status, assignee_id: editForm.assignee_id ? Number(editForm.assignee_id) : null, due_date: editForm.due_date || null }); setEditing(null); await load(); } catch (e: any) { setError(e.response?.data?.detail || "Could not update task."); } };
  return <Container sx={{ py: 4 }}><Typography variant="h4" component="h1" sx={{ mb: 3 }}>Tasks</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}><TextField label="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} /><TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 180 }}><MenuItem value="">All statuses</MenuItem>{statuses.map((s) => <MenuItem key={s} value={s}>{s.replace("_", " ")}</MenuItem>)}</TextField></Stack>
    {loading ? <CircularProgress /> : tasks.length === 0 ? <Typography color="text.secondary">No tasks found.</Typography> : <Stack spacing={2}>{tasks.map((task) => <Card key={task.id}><CardContent><Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between" alignItems={{ sm: "center" }}><div><Typography variant="h6">{task.title}</Typography><Typography color="text.secondary">{task.meeting ? `Meeting: ${task.meeting.title} · ` : ""}{task.assignee ? `Assigned to ${task.assignee.first_name} ${task.assignee.last_name}` : "Unassigned"} · Due {task.due_date || "date not set"}</Typography></div><Stack direction="row" spacing={1}><TextField select label="Status" size="small" value={task.status} onChange={(e) => update(task, e.target.value as TaskStatus)} sx={{ minWidth: 160 }}>{statuses.map((s) => <MenuItem key={s} value={s}>{s.replace("_", " ")}</MenuItem>)}</TextField>{canEdit(task) && <Button onClick={() => openEditor(task)}>Edit details</Button>}</Stack></Stack></CardContent></Card>)}</Stack>}
    <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="sm"><DialogTitle>Edit task</DialogTitle><DialogContent><Stack spacing={2} sx={{ mt: 1 }}>
      <TextField label="Title" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
      <TextField select label="Status" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>{statuses.map((s) => <MenuItem key={s} value={s}>{s.replace("_", " ")}</MenuItem>)}</TextField>
      <TextField select label="Assignee" value={editForm.assignee_id} onChange={(e) => setEditForm({ ...editForm, assignee_id: e.target.value })}><MenuItem value="">Unassigned</MenuItem>{users.map((person) => <MenuItem key={person.id} value={String(person.id)}>{person.first_name} {person.last_name} · {person.email}</MenuItem>)}</TextField>
      <TextField label="Due date" type="date" value={editForm.due_date} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} InputLabelProps={{ shrink: true }} />
    </Stack></DialogContent><DialogActions><Button onClick={() => setEditing(null)}>Cancel</Button><Button variant="contained" onClick={saveTask} disabled={!editForm.title.trim()}>Save</Button></DialogActions></Dialog>
  </Container>;
}
