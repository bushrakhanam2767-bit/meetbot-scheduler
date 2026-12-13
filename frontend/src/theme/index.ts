import { createTheme } from "@mui/material/styles";

const neonViolet = "#8B5CF6";
const neonCyan = "#22D3EE";
const neonPink = "#EC4899";
const darkBg = "#07070F";
const cardBg = "rgba(15, 15, 25, 0.55)";

export const theme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: darkBg,
      paper: cardBg,
    },
    primary: { main: neonViolet },
    secondary: { main: neonCyan },
    error: { main: neonPink },
    text: {
      primary: "#ffffff",
      secondary: "#9ca3af",
    },
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    h1: { fontSize: "2.5rem", fontWeight: 800, letterSpacing: "-0.02em", color: "#ffffff" },
    h2: { fontSize: "2rem", fontWeight: 700, letterSpacing: "-0.01em", color: "#ffffff" },
    h3: { fontSize: "1.75rem", fontWeight: 600, color: "#ffffff" },
    body1: { fontSize: "1rem", lineHeight: 1.6, color: "#ffffff" },
    body2: { fontSize: "0.875rem", lineHeight: 1.5, color: "#a5b4fc" },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: cardBg,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          background: cardBg,
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: "1px solid rgba(139, 92, 246, 0.35)",
          borderRadius: 20,
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.5)",
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            background: "rgba(0, 0, 0, 0.4)",
            borderRadius: 12,
            border: "1px solid rgba(255, 255, 255, 0.08)",
            "&:hover": {
              border: "1px solid rgba(139, 92, 246, 0.4)",
            },
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: "rgba(7, 7, 15, 0.8)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          textTransform: "none",
          fontWeight: 600,
        },
        containedPrimary: {
          background: `linear-gradient(135deg, ${neonViolet}, ${neonPink})`,
          "&:hover": {
            background: `linear-gradient(135deg, ${neonViolet}, ${neonPink})`,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          border: "1px solid rgba(255, 255, 255, 0.08)",
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          background: "rgba(15, 15, 25, 0.6)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255, 255, 255, 0.06)",
        },
      },
    },
    MuiCircularProgress: {
      styleOverrides: {
        root: {
          color: neonViolet,
        },
      },
    },
  },
});