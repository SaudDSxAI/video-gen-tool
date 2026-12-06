"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { User } from "@/types";

export function useAuth() {
  const { data, isLoading } = useQuery<User>({
    queryKey: ["me"],
    queryFn: () => api.get<User>("/auth/me"),
    retry: false,
    // until the backend answers once, keep asking, so the app opens by itself as soon as start.sh has it running
    refetchInterval: (q) => (q.state.data ? false : 3000),
  });
  // once we got an answer, a failed background refetch (backend restarting) must NOT throw the user out of the app
  return { user: data ?? null, isLoading, isAuthenticated: !!data };
}
