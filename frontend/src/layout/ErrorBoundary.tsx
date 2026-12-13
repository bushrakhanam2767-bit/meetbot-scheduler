import { Component, type ErrorInfo, type ReactNode } from "react";
import { Alert, Box, Button, Container, Typography } from "@mui/material";

type Props = { children: ReactNode; resetKey?: string };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("MeetBot render error:", error, info.componentStack);
  }

  componentDidUpdate(previous: Props) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error" role="alert" sx={{ mb: 2 }}>
          A page error occurred. The rest of MeetBot is still available.
        </Alert>
        <Typography variant="h5" component="h1" gutterBottom>
          This page could not be displayed
        </Typography>
        <Box component="pre" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "text.secondary", fontFamily: "monospace" }}>
          {this.state.error.message}
        </Box>
        <Button variant="contained" onClick={() => this.setState({ error: null })}>
          Try again
        </Button>
      </Container>
    );
  }
}
