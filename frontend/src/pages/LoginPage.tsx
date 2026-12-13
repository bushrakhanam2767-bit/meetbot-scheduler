import React, { useState } from "react";
import { Box, Container, Typography, TextField, Button, Card, Alert, Link as MuiLink } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/hooks";
import { loginStart, loginSuccess, loginFailure } from "@/store";
import { authApi } from "@/api/auth";
import { setTokens } from "@/api/client";

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((state) => state.auth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    dispatch(loginStart());
    try {
      const res = await authApi.login({ email, password });
      dispatch(loginSuccess({ user: res.user, tokens: res.tokens }));
      setTokens(res.tokens.access, res.tokens.refresh);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || "Login failed";
      dispatch(loginFailure(msg));
    }
  };

  return (
    <Container sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Card sx={{ maxWidth: 420, p: 4 }}>
        <Typography variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>
          Sign in to MeetBot
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Box component="div" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <TextField
              required
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoFocus
              disabled={loading}
            />
            <TextField
              required
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={loading}
            />
            <Button type="submit" variant="contained" fullWidth sx={{ mt: 1 }} disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </Box>
        </form>
        <Typography sx={{ mt: 3, textAlign: "center", color: "text.secondary" }}>
          Don't have an account?{" "}
          <MuiLink component="a" href="/register" sx={{ color: "primary.main", fontWeight: 600 }}>
            Create account
          </MuiLink>
        </Typography>
        <Typography sx={{ mt: 1, textAlign: "center", color: "text.secondary", fontSize: "0.85rem" }}>
          Demo: manager@meetbot.dev / Demo@12345
        </Typography>
      </Card>
    </Container>
  );
};