import { Disc3, FileUp, LayoutDashboard, Library, type LucideIcon } from "lucide-react";

export interface AppNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Extra path prefixes that should mark this item active */
  match?: string[];
}

export const appNav: AppNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Library", href: "/library", icon: Library },
  { label: "Import", href: "/import", icon: FileUp },
  { label: "Sets", href: "/sets", icon: Disc3 },
];

export function isActive(pathname: string, item: AppNavItem): boolean {
  const prefixes = [item.href, ...(item.match ?? [])];
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
