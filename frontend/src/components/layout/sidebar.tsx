"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, ImageIcon, Mic, Users, BookMarked, BarChart3, Settings, LogOut, Moon, Sun, Sparkles,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/images", label: "Images", icon: ImageIcon },
  { href: "/voice", label: "Voice", icon: Mic },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/library", label: "Library", icon: BookMarked },
  { href: "/usage", label: "Usage", icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  async function handleLogout() {
    await api.post("/auth/logout");
    queryClient.clear();
    router.push("/login");
  }

  const initials = (user?.name || user?.email || "?").slice(0, 1).toUpperCase();

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-bg-elevated/60 px-3 py-4">
      <div className="flex items-center gap-2 px-2 pb-6 pt-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Sparkles className="h-4 w-4" />
        </div>
        <span className="text-[15px] font-semibold tracking-tight text-text">Studio</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active = pathname?.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-colors",
                active ? "bg-accent-soft text-accent" : "text-text-muted hover:bg-bg-subtle hover:text-text"
              )}
            >
              <Icon className="h-[17px] w-[17px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-1 border-t border-border pt-3">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-colors",
            pathname?.startsWith("/settings") ? "bg-accent-soft text-accent" : "text-text-muted hover:bg-bg-subtle hover:text-text"
          )}
        >
          <Settings className="h-[17px] w-[17px]" />
          Settings
        </Link>

        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium text-text-muted transition-colors hover:bg-bg-subtle hover:text-text"
        >
          {theme === "dark" ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>

        <div className="mt-2 flex items-center gap-2.5 rounded-[10px] px-3 py-2">
          <Avatar className="h-7 w-7">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <span className="flex-1 truncate text-[13px] text-text-muted">{user?.email}</span>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleLogout} title="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
