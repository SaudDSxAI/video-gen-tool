"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderOpen, Menu, X, SlidersHorizontal } from "lucide-react";
import { Clapperboard } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/folders", label: "Home", icon: Clapperboard },
  { href: "/folders/open", label: "All projects", icon: FolderOpen },
  { href: "/channels", label: "Channels", icon: SlidersHorizontal },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="md:hidden">
      <div className="flex items-center justify-between border-b border-border bg-bg/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="tally" aria-hidden />
          <span className="font-mono text-[13px] font-semibold uppercase tracking-[0.22em] text-text">Studio</span>
        </div>
        <button onClick={() => setOpen(true)} className="text-text-muted">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setOpen(false)}>
          <div
            className="absolute right-0 top-0 h-full w-64 bg-bg-elevated p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex justify-end">
              <button onClick={() => setOpen(false)} className="text-text-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV.map((item) => {
                const active = item.href === "/folders" ? pathname === item.href : pathname?.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-medium",
                      active ? "bg-bg-subtle text-text nav-active" : "text-text-muted hover:bg-bg-subtle"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
