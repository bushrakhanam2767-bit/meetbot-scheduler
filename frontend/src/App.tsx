import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Provider, useDispatch } from "react-redux";
import { CssBaseline } from "@mui/material";
import { AppLayout } from "@/layout/AppLayout";
import { ProtectedRoute } from "@/layout/ProtectedRoute";
import { store } from "@/store";
import { initializationComplete, setUser } from "@/store";
import { getAccessToken, clearTokens } from "@/api/client";
import { authApi } from "@/api/auth";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { AvailabilityPage } from "@/features/availability/AvailabilityPage";
import { MeetingsPage } from "@/features/meetings/MeetingsPage";
import { TasksPage } from "@/features/tasks/TasksPage";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { MeetingDetailsPage } from "@/features/meetings/MeetingDetailsPage";
import { ErrorBoundary } from "@/layout/ErrorBoundary";
import type { RootState } from "@/store";

function AppRoutes() {
  const dispatch = useDispatch();

  useEffect(() => {
    const token = getAccessToken();
    if (token) {
      const state = store.getState() as RootState;
      if (!state.auth.user) {
        authApi.me().then((user) => {
          dispatch(setUser(user));
        }).catch(() => {
          clearTokens();
          dispatch({ type: "auth/logout" });
        });
      }
    } else {
      dispatch(initializationComplete());
    }
  }, []);

  return (
    <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="availability" element={<AvailabilityPage />} />
              <Route path="meetings" element={<MeetingsPage />} />
              <Route path="meetings/:id" element={<MeetingDetailsPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    </ErrorBoundary>
  );
}

export default function App() {
  return <Provider store={store}><BrowserRouter><CssBaseline /><AppRoutes /></BrowserRouter></Provider>;
}
