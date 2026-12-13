import { createTheme } from "@mui/material/styles";

const neonViolet = "#b388ff";
const neonCyan = "#4dd0e1";
const neonPink = "#ff4081";
const darkBg = "#0a0a0f";
const cardBg = "rgba(255, 255, 255, 0.04)";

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
      secondary: "#a5b4fc",
    },
  },
  typography: {
    fontFamily: '"Inter", system-ui, sans-serif',
    h1: { fontSize: "2.5rem", fontWeight: 700, letterSpacing: "-0.02em" },
    h2: { fontSize: "2rem", fontWeight: 700, letterSpacing: "-0.01em" },
    h3: { fontSize: "1.75rem", fontWeight: 600 },
    body1: { fontSize: "1rem", lineHeight: 1.6 },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          background: cardBg,
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 16,
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            background: "rgba(0, 0, 0, 0.3)",
            borderRadius: 10,
          },
        },
      },
    },
  },
});