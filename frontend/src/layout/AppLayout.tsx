import React, { useState } from "react";
import { Box, Toolbar, IconButton, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider, Typography, useTheme } from "@mui/material";
import { Menu as MenuIcon, Dashboard as DashboardIcon, CalendarMonth as CalendarIcon, Task as TaskIcon, Person as PersonIcon, Logout as LogoutIcon } from "@mui/icons-material";
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import { useAppDispatch } from "@/hooks";
import { logout } from "@/store";
import { ErrorBoundary } from "@/layout/ErrorBoundary";

const drawerWidth = 260;

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: <DashboardIcon /> },
  { path: "/availability", label: "Availability", icon: <CalendarIcon /> },
  { path: "/meetings", label: "Meetings", icon: <CalendarIcon /> },
  { path: "/tasks", label: "Tasks", icon: <TaskIcon /> },
  { path: "/profile", label: "Profile", icon: <PersonIcon /> },
];

export const AppLayout: React.FC = () => {
  const [open, setOpen] = useState(true);
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <Box component="div" style={{ display: "flex", minHeight: "100vh", backgroundColor: "#0a0a0f" }}>
      <Box
            component="aside"
            aria-hidden={!open}
            className="sidebar-drawer"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              height: "100vh",
              width: drawerWidth,
              background: "rgba(10, 10, 15, 0.9)",
              backdropFilter: "blur(12px)",
              borderRight: "1px solid rgba(255, 255, 255, 0.08)",
              zIndex: 1200,
              transform: open ? "translateX(0)" : `translateX(-${drawerWidth}px)`,
              transition: "transform 0.2s ease",
              pointerEvents: open ? "auto" : "none",
            }}
          >
            <Toolbar sx={{ display: "flex", alignItems: "center", padding: "0 16px" }}>
              <IconButton
                onClick={() => setOpen(false)}
                sx={{ mr: 2, color: theme.palette.primary.main }}
              >
                <MenuIcon fontSize="small" />
              </IconButton>
              <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: "-0.05em" }}>
                MeetBot
              </Typography>
            </Toolbar>
            <Divider sx={{ mt: 1, mb: 2, borderColor: "rgba(255,255,255,0.08)" }} />
            <List>
              {navItems.map((item) => (
                <ListItem key={item.path} disablePadding>
                  <ListItemButton
                    component={Link}
                    to={item.path}
                    selected={location.pathname === item.path}
                    sx={{
                      borderRadius: 10,
                      mb: 1,
                      mx: 2,
                      "&.Mui-selected": {
                        background: "linear-gradient(90deg, rgba(179, 136, 255, 0.15), transparent)",
                        color: theme.palette.primary.main,
                      },
                    }}
                  >
                    <ListItemIcon sx={{ color: "inherit" }}>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} />
                  </ListItemButton>
                </ListItem>
              ))}
              <Divider sx={{ my: 2, borderColor: "rgba(255,255,255,0.08)" }} />
              <ListItem disablePadding>
                <ListItemButton
                  onClick={handleLogout}
                  sx={{
                    borderRadius: 10,
                    mb: 1,
                    mx: 2,
                    "&:hover": { background: "rgba(255, 64, 129, 0.1)" },
                  }}
                >
                  <ListItemIcon sx={{ color: theme.palette.error.main }}><LogoutIcon fontSize="small" /></ListItemIcon>
                  <ListItemText primary="Logout" />
                </ListItemButton>
              </ListItem>
            </List>
          </Box>
      <Box
        component="nav"
        sx={{
          width: open ? drawerWidth : 72,
          flexShrink: 0,
          position: "fixed",
          left: 0,
          top: 0,
          height: "100vh",
          zIndex: 1100,
          transition: theme.transitions.create("width", { easing: theme.transitions.easing.sharp, duration: 0.2 }),
          background: "rgba(10, 10, 15, 0.85)",
          backdropFilter: "blur(12px)",
          borderRight: "1px solid rgba(255, 255, 255, 0.06)",
        }}
      >
        <Toolbar sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {!open && <IconButton aria-label="Open navigation" onClick={() => setOpen(true)} sx={{ color: theme.palette.primary.main }}><MenuIcon /></IconButton>}
          <Typography style={{ marginLeft: 2, fontWeight: 800, fontSize: "1.2rem", letterSpacing: "-0.03em", color: "#b388ff" }}>
            MB
          </Typography>
        </Toolbar>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          marginLeft: open ? `${drawerWidth}px` : "72px",
          padding: "24px 32px",
          minHeight: "100vh",
        }}
      >
        <ErrorBoundary resetKey={location.pathname}>
          <Outlet />
        </ErrorBoundary>
      </Box>
    </Box>
  );
};
