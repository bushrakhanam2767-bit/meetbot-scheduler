import React, { useEffect, useState } from "react";
import { Container, Typography, Card, CardContent, CircularProgress, Chip } from "@mui/material";
import { useAppSelector } from "@/hooks";
import { usersApi } from "@/api/users";
import type { User } from "@/types";

export const ProfilePage: React.FC = () => {
  const { isAuthenticated, loading } = useAppSelector((state) => state.auth);
  const [user, setUser] = useState<User | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated]);

  const load = async () => {
    setLoadingData(true);
    try {
      const u = await usersApi.me();
      setUser(u);
    } catch {
      // silent
    } finally {
      setLoadingData(false);
    }
  };

  if (loading || loadingData) return <CircularProgress />;

  return (
    <Container sx={{ py: 4 }}>
      <Typography variant="h6" component="h3" sx={{ mb: 3 }}>Profile</Typography>
      {user ? (
        <Card sx={{ p: 3, maxWidth: 400 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary" component="p">Email</Typography>
            <Typography variant="h6" component="p">{user.email}</Typography>
            <Typography variant="body2" color="text.secondary" component="p" sx={{ mt: 2 }}>Name</Typography>
            <Typography variant="h6" component="p">{user.first_name} {user.last_name}</Typography>
            <Typography variant="body2" color="text.secondary" component="p" sx={{ mt: 2 }}>Role</Typography>
            <Chip size="small" label={user.role} color="primary" />
            <Typography variant="body2" color="text.secondary" component="p" sx={{ mt: 2 }}>Timezone</Typography>
            <Typography variant="body2" component="p">{user.timezone}</Typography>
          </CardContent>
        </Card>
      ) : (
        <Typography color="text.secondary">Unable to load profile.</Typography>
      )}
    </Container>
  );
};