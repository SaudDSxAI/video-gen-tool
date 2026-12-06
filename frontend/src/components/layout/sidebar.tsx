"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { useSystemStatus } from "@/hooks/use-video-folders";
import { isActive, NAV } from "./nav";

/** Green / amber / red dot: is this computer ready to render? Details are on Home. */
export function SystemDot() {
  const { data, isError } = useSystemStatus();
  const state = isError ? "down" : !data ? "unknown" : !data.ok ? "error" : data.problems.length ? "warning" : "ok";
  const label = { down: "Backend not answering", unknown: "Checking…", error: "Needs fixing", warning: "Ready, with notes", ok: "Ready" }[state];
  return (
    <Link href="/folders" title={data?.problems.map((p) => p.text).join("\n") || label}
      className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] text-text-muted transition-colors hover:bg-bg-subtle hover:text-text">
      <span className={cn("h-2 w-2 rounded-full", {
        ok: "bg-success", warning: "bg-warning", error: "bg-danger", down: "bg-danger", unknown: "bg-border-strong",
      }[state])} />
      {label}
      {data?.claude_listening && <span className="ml-auto font-mono text-[11px] text-text-faint">Claude on</span>}
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-bg px-3 py-4 md:flex">
      <Link href="/folders" className="flex items-center gap-2 px-2 pb-6 pt-1">
        <span className="tally" aria-hidden />
        <span className="font-mono text-[14px] font-semibold uppercase tracking-[0.22em] text-text">Studio</span>
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-colors",
                isActive(item.href, pathname) ? "bg-bg-subtle text-text nav-active" : "text-text-muted hover:bg-bg-subtle hover:text-text",
              )}>
              <Icon className="h-[17px] w-[17px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-1 border-t border-border pt-3">
        <SystemDot />
        <button onClick={() => setTheme(dark ? "light" : "dark")}
          className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] text-text-muted transition-colors hover:bg-bg-subtle hover:text-text">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {dark ? "Light mode" : "Dark mode"}
        </button>
      </div>
    </aside>
  );
}
