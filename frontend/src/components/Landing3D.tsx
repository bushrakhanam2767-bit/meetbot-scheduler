import React, { Suspense, useEffect } from "react";
import { Box, CircularProgress } from "@mui/material";

const CalendarScene = React.lazy(() => import("@/features/auth/Calendar3D").then((mod) => ({ default: mod.Calendar3D })));

export const Landing3D: React.FC = () => {
  useEffect(() => {
    const root = document.getElementById("root");
    if (root) root.style.background = "radial-gradient(circle at top left, #1a1a2e, #0a0a0f 60%)";
    return () => {
      if (root) root.style.background = "";
    };
  }, []);

  return (
    <Box component="div" style={{ height: "100vh", width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Suspense fallback={<CircularProgress size={48} sx={{ color: "primary.main" }} />}>
        <CalendarScene />
      </Suspense>
    </Box>
  );
};