"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "./sidebar";
import { MobileNav } from "./mobile-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg text-sm text-text-faint">
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg px-6 text-center text-sm text-text-muted">
        The studio backend is not answering yet. Start the app with <code className="mx-1 font-mono">bash start.sh</code> -- this page opens by itself once it is running.
      </div>
    );
  }

  // the Studio (one video) is a full-screen editor like CapCut: no side menu, no page scrolling
  if (pathname?.startsWith("/folders/studio")) return <div className="h-screen overflow-hidden bg-bg">{children}</div>;

  return (
    <div className="flex h-screen flex-col md:flex-row bg-bg">
      <Sidebar />
      <MobileNav />
      <main id="app-main" className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
