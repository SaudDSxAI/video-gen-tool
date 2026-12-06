"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, FolderOpen, Moon, Sun, SlidersHorizontal } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/folders", label: "Home", icon: Clapperboard },
  { href: "/folders/open", label: "All projects", icon: FolderOpen },
  { href: "/channels", label: "Channels", icon: SlidersHorizontal },
];

export function Sidebar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();



  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-bg px-3 py-4">
      <div className="flex items-center gap-2 px-2 pb-6 pt-1">
        <span className="tally" aria-hidden />
        <span className="font-mono text-[14px] font-semibold uppercase tracking-[0.22em] text-text">Studio</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active = item.href === "/folders" ? pathname === item.href : pathname?.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-colors",
                active ? "bg-bg-subtle text-text nav-active" : "text-text-muted hover:bg-bg-subtle hover:text-text"
              )}
            >
              <Icon className="h-[17px] w-[17px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-1 border-t border-border pt-3">

        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium text-text-muted transition-colors hover:bg-bg-subtle hover:text-text"
        >
          {theme === "dark" ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>

      </div>
    </aside>
  );
}
