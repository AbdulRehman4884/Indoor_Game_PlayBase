import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useGetCurrentUser } from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react/src/generated/api.schemas";

interface AuthState {
  token: string | null;
  setToken: (token: string | null) => void;
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setToken: (token) => set({ token }),
      setUser: (user) => set({ user }),
      logout: () => {
        set({ token: null, user: null });
        localStorage.removeItem('auth_token');
      },
    }),
    {
      name: 'indoor-games-auth',
    }
  )
);

// Helper hook to sync user data with server
export function useAuth() {
  const { token, user, setToken, setUser, logout } = useAuthStore();
  
  // Try to fetch user if we have a token
  const { data: serverUser, isError } = useGetCurrentUser({
    query: {
      enabled: !!token,
      retry: false,
    }
  });

  // Sync state
  if (serverUser && JSON.stringify(user) !== JSON.stringify(serverUser)) {
    setUser(serverUser);
  }

  // Handle invalid token
  if (isError && token) {
    logout();
  }

  return {
    user,
    token,
    isAuthenticated: !!token && !!user,
    isAdmin: user?.role === "admin",
    /** Venue portal: only venue_manager (super admin uses /admin, not /venue-manager) */
    isVenueManager: user?.role === "venue_manager",
    setToken,
    setUser,
    logout
  };
}
