import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Button, Card, CardContent, Chip, CircularProgress, Container, FormControl, InputLabel, MenuItem, OutlinedInput, Select, Stack, TextField, Typography } from "@mui/material";
import { useAppSelector } from "@/hooks";
import { meetingsApi } from "@/api/meetings";
import { usersApi } from "@/api/users";
import type { CreateMeeting, Meeting, User } from "@/types";

const localIso = (value: string) => new Date(value).toISOString();
const initialForm = (): CreateMeeting => ({ title: "", duration_minutes: 60, participant_ids: [], range_start: "", range_end: "" });

export function MeetingsPage() {
  const user = useAppSelector((state) => state.auth.user);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const load = useCallback(async () => { setLoading(true); try { const [m, u] = await Promise.all([meetingsApi.list({ page_size: 100, search: search || undefined, status: status || undefined }), usersApi.list()]); setMeetings(m.results); setUsers(u.filter((person) => person.id !== user?.id)); setError(""); } catch (e: any) { setError(e.response?.data?.detail || "Could not load meetings."); } finally { setLoading(false); } }, [search, status, user?.id]);
  useEffect(() => { load(); }, [load]);
  const create = async (event: React.FormEvent) => { event.preventDefault(); setError(""); try { await meetingsApi.create({ ...form, range_start: localIso(form.range_start), range_end: localIso(form.range_end) }); setCreating(false); setForm(initialForm()); await load(); } catch (e: any) { setError(e.response?.data?.detail || "Could not create meeting. Check the date range and fields."); } };
  return <Container sx={{ py: 4 }}>
    <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2} sx={{ mb: 3 }}><Typography variant="h4" component="h1">Meetings</Typography><Button variant="contained" onClick={() => setCreating((v) => !v)}>{creating ? "Close form" : "Create meeting"}</Button></Stack>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    {creating && <Card sx={{ mb: 3 }}><CardContent><Typography variant="h6" sx={{ mb: 2 }}>Plan a meeting</Typography><Stack component="form" onSubmit={create} spacing={2}>
      <TextField label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
      <TextField label="Duration (minutes)" type="number" inputProps={{ min: 15, max: 480, step: 15 }} value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} required />
      <FormControl><InputLabel id="participants-label">Participants</InputLabel><Select labelId="participants-label" multiple value={form.participant_ids} onChange={(e) => setForm({ ...form, participant_ids: e.target.value as number[] })} input={<OutlinedInput label="Participants" />} renderValue={(selected) => users.filter((u) => selected.includes(u.id)).map((u) => `${u.first_name} ${u.last_name}`).join(", ")}>{users.map((u) => <MenuItem key={u.id} value={u.id}>{u.first_name} {u.last_name} ({u.email})</MenuItem>)}</Select></FormControl>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}><TextField label="Earliest time" type="datetime-local" value={form.range_start} onChange={(e) => setForm({ ...form, range_start: e.target.value })} InputLabelProps={{ shrink: true }} required fullWidth /><TextField label="Latest time" type="datetime-local" value={form.range_end} onChange={(e) => setForm({ ...form, range_end: e.target.value })} InputLabelProps={{ shrink: true }} required fullWidth /></Stack>
      <Button type="submit" variant="contained" disabled={!form.range_start || !form.range_end}>Create draft and choose a slot</Button>
    </Stack></CardContent></Card>}
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}><TextField label="Search title" value={search} onChange={(e) => setSearch(e.target.value)} /><TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 180 }}><MenuItem value="">All statuses</MenuItem>{["DRAFT", "SCHEDULED", "COMPLETED", "CANCELLED"].map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField></Stack>
    {loading ? <CircularProgress /> : meetings.length === 0 ? <Typography color="text.secondary">No meetings found.</Typography> : <Stack spacing={2}>{meetings.map((m) => <Card key={m.id}><CardContent><Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} justifyContent="space-between"><div><Typography variant="h6">{m.title}</Typography><Typography color="text.secondary">{m.start ? new Date(m.start).toLocaleString() : `${m.duration_minutes} min · draft window`}</Typography></div><Stack direction="row" spacing={1}><Chip label={m.status} color="primary" /><Button component={Link} to={`/meetings/${m.id}`}>Details</Button>{user?.id === m.organizer.id && <Button color="error" onClick={async () => { try { await meetingsApi.remove(m.id); await load(); } catch (e: any) { setError(e.response?.data?.detail || "Could not delete meeting."); } }}>Delete</Button>}</Stack></Stack></CardContent></Card>)}</Stack>}
  </Container>;
}
