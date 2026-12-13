import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, Card, CardContent, Chip, CircularProgress, Container, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useAppSelector } from "@/hooks";
import { meetingsApi } from "@/api/meetings";
import type { Meeting, Slot } from "@/types";

const dateLabel = (value: string | null) => value ? new Date(value).toLocaleString() : "Not scheduled";

export function MeetingDetailsPage() {
  const { id } = useParams();
  const user = useAppSelector((state) => state.auth.user);
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => { if (id) setMeeting(await meetingsApi.get(Number(id))); };
  useEffect(() => { load().catch((e) => setError(e.response?.data?.detail || "Could not load meeting.")); }, [id]);
  if (!meeting) return <Container sx={{ py: 4 }}>{error ? <Alert severity="error">{error}</Alert> : <CircularProgress />}</Container>;
  const isOrganizer = user?.id === meeting.organizer.id;
  const participant = meeting.participants.find((p) => p.user.id === user?.id);
  const canSchedule: boolean = Boolean(isOrganizer && meeting.status === "DRAFT");
  const run = async (action: () => Promise<unknown>) => { setBusy(true); setError(""); try { await action(); await load(); } catch (e: any) { setError(e.response?.data?.detail || "Action failed. Please try again."); } finally { setBusy(false); } };
  const suggest = () => run(async () => { const found = await meetingsApi.suggestSlots({ participant_ids: meeting.participants.map((p) => p.user.id).filter((personId) => personId !== meeting!.organizer.id), duration_minutes: meeting!.duration_minutes, range_start: meeting!.range_start, range_end: meeting!.range_end }); setSlots(found); setSlot(found[0]?.start || ""); });
  return <Container sx={{ py: 4, maxWidth: "md" }}>
    <Button component={Link} to="/meetings" sx={{ mb: 2 }}>← Meetings</Button>
    <Card><CardContent>
      <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap"><Typography variant="h4" component="h1">{meeting.title}</Typography><Chip label={meeting.status} color="primary" /></Stack>
      <Typography sx={{ mt: 2 }}>Organizer: {meeting.organizer.first_name} {meeting.organizer.last_name} · {meeting.duration_minutes} minutes</Typography>
      <Typography color="text.secondary">Window: {dateLabel(meeting.range_start)} – {dateLabel(meeting.range_end)}</Typography>
      <Typography color="text.secondary">Meeting time: {dateLabel(meeting.start)}{meeting.end ? ` – ${dateLabel(meeting.end)}` : ""}</Typography>
      <Typography variant="h6" sx={{ mt: 3 }}>Participants</Typography>
      {meeting.participants.map((p) => <Typography key={p.user.id}>{p.user.first_name} {p.user.last_name} · {p.response}</Typography>)}
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      {busy && <CircularProgress size={24} sx={{ mt: 2 }} />}
      {canSchedule ? <div style={{ marginTop: 24 }}>
        <Button variant="outlined" onClick={suggest} disabled={busy}>Find available slots</Button>
        {slots.length > 0 && <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
          <TextField select label="Suggested time" value={slot} onChange={(e) => setSlot(e.target.value)} fullWidth>{slots.map((s) => <MenuItem key={s.start} value={s.start}>{dateLabel(s.start)} – {new Date(s.end).toLocaleTimeString()}</MenuItem>)}</TextField>
          <Button variant="contained" disabled={!slot || busy} onClick={() => run(() => meetingsApi.schedule(meeting.id, slot))}>Schedule</Button>
        </Stack>}
      </div> : null}
      {!isOrganizer && meeting.status === "SCHEDULED" && participant?.response === "PENDING" ? <Stack direction="row" spacing={1} sx={{ mt: 3 }}>
        <Button variant="contained" onClick={() => run(() => meetingsApi.respond(meeting.id, "ACCEPTED"))}>Accept</Button>
        <Button color="error" onClick={() => run(() => meetingsApi.respond(meeting.id, "DECLINED"))}>Decline</Button>
      </Stack> : null}
      {isOrganizer && (meeting.status === "SCHEDULED" || meeting.status === "COMPLETED") ? <div style={{ marginTop: 24 }}>
        <Typography variant="h6">Meeting notes</Typography><TextField multiline minRows={4} fullWidth value={notes || meeting.notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add notes or action items" sx={{ mt: 1 }} />
        <Button variant="contained" sx={{ mt: 1 }} disabled={!notes.trim() || busy} onClick={() => run(() => meetingsApi.addNotes(meeting.id, notes))}>Save notes and extract tasks</Button>
      </div> : null}
      {meeting.notes && <Alert severity="info" sx={{ mt: 3 }}><strong>Saved notes:</strong> {meeting.notes}</Alert>}
    </CardContent></Card>
  </Container>;
}
