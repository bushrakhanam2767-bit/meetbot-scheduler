import React, { useState } from "react";
import { Box, Container, Typography, TextField, Button, Card, Alert, Link as MuiLink } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/hooks";
import { loginStart, loginSuccess } from "@/store";
import { authApi } from "@/api/auth";
import { setTokens } from "@/api/client";

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [form, setForm] = useState<{
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    role: "EMPLOYEE" | "MANAGER";
    timezone: string;
  }>({
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    role: "EMPLOYEE",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    dispatch(loginStart());
    try {
      await authApi.register(form);
      // Register returns User only (no tokens per contract); login to get tokens
      const res = await authApi.login({ email: form.email, password: form.password });
      dispatch(loginSuccess({ user: res.user, tokens: res.tokens }));
      setTokens(res.tokens.access, res.tokens.refresh);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || "Registration failed");
    }
  };

  return (
    <Container style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Card sx={{ maxWidth: 460, p: 4 }}>
        <Typography variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>
          Create account
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Box component="div" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <TextField
              required
              fullWidth
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
              autoFocus
            />
            <TextField
              required
              fullWidth
              label="Password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
            />
            <TextField
              required
              fullWidth
              label="First name"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              autoComplete="given-name"
            />
            <TextField
              required
              fullWidth
              label="Last name"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              autoComplete="family-name"
            />
            <TextField
              select
              fullWidth
              label="Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as "EMPLOYEE" | "MANAGER" })}
            >
              <option value="EMPLOYEE">Employee</option>
              <option value="MANAGER">Manager</option>
            </TextField>
            <TextField
              required
              fullWidth
              label="Timezone"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            />
            <Button type="submit" variant="contained" fullWidth sx={{ mt: 1 }}>
              Create account
            </Button>
          </Box>
        </form>
        <Typography sx={{ mt: 3, textAlign: "center", color: "text.secondary" }}>
          Already have an account?{" "}
          <MuiLink component="a" href="/login" sx={{ color: "primary.main", fontWeight: 600 }}>
            Sign in
          </MuiLink>
        </Typography>
      </Card>
    </Container>
  );
};