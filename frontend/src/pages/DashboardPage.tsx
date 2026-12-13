import React, { useEffect, useState } from "react";
import { Container, Typography, Grid, Paper, Card, CardContent, CircularProgress, Chip, Alert, Button } from "@mui/material";
import { Link } from "react-router-dom";
import { useAppSelector } from "@/hooks";
import { dashboardApi } from "@/api/dashboard";
import { meetingsApi } from "@/api/meetings";
import { tasksApi } from "@/api/tasks";
import { Orbs3D } from "@/components/orbs/Orbs3D";
import type { Meeting, Task, DashboardStats } from "@/types";

export const DashboardPage: React.FC = () => {
  const { user, isAuthenticated, loading } = useAppSelector((state) => state.auth);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      setLoadingData(true);
      try {
        const [s, m, t] = await Promise.all([
          dashboardApi.getStats(),
          meetingsApi.list({ page_size: 5, status: "SCHEDULED" }),
          tasksApi.list({ page_size: 5 }),
        ]);
        setStats(s);
        setMeetings(m.results.slice(0, 5));
        setTasks(t.results);
        setError("");
      } catch {
        setError("Dashboard data load nahi hua. API connection check karke refresh karein.");
      } finally {
        setLoadingData(false);
      }
    };
    if (isAuthenticated) loadData();
  }, [isAuthenticated]);

  if (loading || !isAuthenticated) return <CircularProgress />;

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h2" component="h1" sx={{ mb: 4, display: "flex", alignItems: "center", gap: 1 }}>
        Dashboard
        <Chip size="small" label={user?.role === "MANAGER" ? "Manager" : "Employee"} color="primary" />
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loadingData ? (
        <CircularProgress sx={{ mx: "auto", my: 4 }} />
      ) : (
        <>
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Card sx={{ p: 3, height: "100%" }}>
                <CardContent>
                  <Typography variant="body2" color="text.secondary" component="p">Upcoming Meetings</Typography>
                  <Typography variant="h4" component="p">{stats?.upcoming_meetings ?? 0}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card sx={{ p: 3, height: "100%" }}>
                <CardContent>
                  <Typography variant="body2" color="text.secondary" component="p">Pending Tasks</Typography>
                  <Typography variant="h4" component="p">{stats?.pending_tasks ?? 0}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card sx={{ p: 3, height: "100%" }}>
                <CardContent>
                  <Typography variant="body2" color="text.secondary" component="p">Accept Rate</Typography>
                  <Typography variant="h4" component="p">{stats?.accept_rate ?? 0}%</Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {stats && <Grid container spacing={3} sx={{ mt: 2 }}>
            <Grid item xs={12}>
              <Orbs3D stats={[stats.upcoming_meetings, stats.pending_tasks, stats.accept_rate]} />
            </Grid>
          </Grid>}

          <Grid container spacing={3} sx={{ mt: 4 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ p: 2, height: "100%" }}>
                <CardContent>
                  <Typography variant="h6" component="h3" sx={{ mb: 2 }}>Upcoming Meetings</Typography>
                  {meetings.length === 0 ? (
                    <Typography color="text.secondary">No upcoming meetings.</Typography>
                  ) : (
                    <Grid container spacing={1}>
                      {meetings.map((m) => (
                        <Grid item xs={12} key={m.id}>
                          <Paper sx={{ p: 1.5, border: 1, borderColor: "divider" }}>
                            <Typography variant="body2" fontWeight="bold" component="p">
                              {m.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {new Date(m.start || m.range_start).toLocaleDateString()} · {m.duration_minutes} min
                            </Typography>
                            <Chip size="small" label={m.status} color="primary" />
                            <Button component={Link} size="small" to={`/meetings/${m.id}`}>Details</Button>
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  )}
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card sx={{ p: 2, height: "100%" }}>
                <CardContent>
                  <Typography variant="h6" component="h3" sx={{ mb: 2 }}>Your Tasks</Typography>
                  {tasks.length === 0 ? (
                    <Typography color="text.secondary">No tasks assigned.</Typography>
                  ) : (
                    <Grid container spacing={1}>
                      {tasks.map((t) => (
                        <Grid item xs={12} key={t.id}>
                          <Paper sx={{ p: 1.5, border: 1, borderColor: "divider" }}>
                            <Typography variant="body2" component="p">{t.title}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {t.status} · {t.due_date || "No due date"}
                            </Typography>
                            <Chip size="small" label={t.status} color={t.status === "DONE" ? "success" : "warning"} />
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}
    </Container>
  );
};
