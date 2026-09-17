"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { UsageSummary } from "@/types";

export function useUsage() {
  return useQuery<UsageSummary>({ queryKey: ["usage"], queryFn: () => api.get<UsageSummary>("/usage/summary") });
}
