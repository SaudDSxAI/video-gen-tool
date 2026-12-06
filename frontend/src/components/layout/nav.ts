import { FolderOpen, Home, SlidersHorizontal } from "lucide-react";

/** The app's menu, shared by the sidebar (desktop) and the mobile menu. */
export const NAV = [
  { href: "/folders", label: "Home", icon: Home },
  { href: "/folders/open", label: "All videos", icon: FolderOpen },
  { href: "/channels", label: "Channels", icon: SlidersHorizontal },
];

export const isActive = (href: string, pathname: string | null) =>
  href === "/folders" ? pathname === href : !!pathname?.startsWith(href);
