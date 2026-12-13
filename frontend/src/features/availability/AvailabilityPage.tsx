import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, CardContent, CircularProgress, Container, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { availabilityApi } from "@/api/availability";
import type { Availability, CreateAvailability } from "@/types";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export function AvailabilityPage() {
  const [items, setItems] = useState<Availability[]>([]);
  const [form, setForm] = useState<CreateAvailability>({ day_of_week: 0, start_time: "09:00", end_time: "17:00" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); try { setItems(await availabilityApi.list()); setError(""); } catch (e: any) { setError(e.response?.data?.detail || "Could not load availability."); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setError(""); try { await availabilityApi.create(form); await load(); } catch (e: any) { const data = e.response?.data; setError(data?.detail || Object.values(data || {}).flat().join(" ") || "Could not save availability."); } };
  return <Container sx={{ py: 4 }}><Typography variant="h4" component="h1" sx={{ mb: 1 }}>Availability</Typography><Typography color="text.secondary" sx={{ mb: 3 }}>Set weekly time windows in your profile timezone.</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    <Card sx={{ mb: 3 }}><CardContent><Stack component="form" onSubmit={submit} direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
      <TextField select label="Day" value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: Number(e.target.value) })} fullWidth>{days.map((d, i) => <MenuItem key={d} value={i}>{d}</MenuItem>)}</TextField>
      <TextField label="Start" type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} InputLabelProps={{ shrink: true }} inputProps={{ step: 900 }} required fullWidth />
      <TextField label="End" type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} InputLabelProps={{ shrink: true }} inputProps={{ step: 900 }} required fullWidth />
      <Button type="submit" variant="contained" disabled={form.end_time <= form.start_time} sx={{ minWidth: 150 }}>Add window</Button>
    </Stack></CardContent></Card>
    {loading ? <CircularProgress /> : items.length === 0 ? <Typography color="text.secondary">No availability added yet.</Typography> : <Stack spacing={1}>{items.map((a) => <Card key={a.id}><CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: "12px !important" }}><Typography>{days[a.day_of_week]} · {a.start_time}–{a.end_time}</Typography><Button color="error" onClick={async () => { try { await availabilityApi.remove(a.id); await load(); } catch (e: any) { setError(e.response?.data?.detail || "Could not delete window."); } }}>Delete</Button></CardContent></Card>)}</Stack>}
  </Container>;
}
