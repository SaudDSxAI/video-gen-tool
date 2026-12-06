"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { isActive, NAV } from "./nav";
import { SystemDot } from "./sidebar";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <div className="flex items-center justify-between border-b border-border bg-bg/90 px-4 py-3 backdrop-blur">
        <Link href="/folders" className="flex items-center gap-2">
          <span className="tally" aria-hidden />
          <span className="font-mono text-[13px] font-semibold uppercase tracking-[0.22em] text-text">Studio</span>
        </Link>
        <button onClick={() => setOpen(true)} className="text-text-muted" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setOpen(false)}>
          <div className="absolute right-0 top-0 flex h-full w-64 flex-col bg-bg-elevated p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex justify-end">
              <button onClick={() => setOpen(false)} className="text-text-muted" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                    className={cn("flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-medium",
                      isActive(item.href, pathname) ? "bg-bg-subtle text-text nav-active" : "text-text-muted hover:bg-bg-subtle")}>
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-border pt-3"><SystemDot /></div>
          </div>
        </div>
      )}
    </div>
  );
}
