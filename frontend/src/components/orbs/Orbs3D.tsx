import React, { Suspense, useState } from "react";
import { CircularProgress, Paper, Typography, Stack } from "@mui/material";

const STAT_COLORS = ["#8B5CF6", "#22D3EE", "#EC4899"]; // violet, cyan, pink

// 2D fallback: stat cards rendered without WebGL
export const OrbsFallback: React.FC<{ stats: number[] }> = ({ stats }) => (
  <Stack direction="row" spacing={2} sx={{ justifyContent: "center", flexWrap: "wrap" }}>
    {stats.map((value, i) => (
      <Paper
        key={i}
        sx={{
          p: 3,
          minWidth: 140,
          textAlign: "center",
          border: `1px solid ${STAT_COLORS[i % STAT_COLORS.length]}44`,
          boxShadow: `0 0 24px ${STAT_COLORS[i % STAT_COLORS.length]}33`,
          borderRadius: 16,
          background: "rgba(255,255,255,0.03)",
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ display: "block", mb: 1 }}>
          Stat {i + 1}
        </Typography>
        <Typography variant="h4" component="p" sx={{ color: STAT_COLORS[i % STAT_COLORS.length], fontWeight: 700 }}>
          {value}
        </Typography>
      </Paper>
    ))}
  </Stack>
);

const OrbsSceneLazy: any = React.lazy(() => import("./OrbsScene").then((mod) => ({ default: mod.OrbsScene })));

const LoadingFallback: React.FC = () => (
  <div style={{ width: "100%", height: 240, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <CircularProgress size={44} sx={{ color: "primary.main" }} />
  </div>
);

export const Orbs3D: React.FC<{ stats: number[] }> = ({ stats }) => {
  const [sceneError, setSceneError] = useState<Error | null>(null);

  return (
    <div style={{ width: "100%", height: 240, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {sceneError ? (
        <OrbsFallback stats={stats} />
      ) : (
        <Suspense fallback={<LoadingFallback />}>
          <OrbsSceneLazy stats={stats} onError={setSceneError} />
        </Suspense>
      )}
    </div>
  );
};

export default Orbs3D;
