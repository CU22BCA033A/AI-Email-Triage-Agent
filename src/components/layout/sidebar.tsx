import Link from "next/link";
import { BarChart3, Inbox, Settings } from "lucide-react";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Inbox", icon: Inbox, enabled: true },
  { href: "/analytics", label: "Analytics", icon: BarChart3, enabled: false },
  { href: "/settings", label: "Settings", icon: Settings, enabled: false },
] as const;

export function Sidebar() {
  return (
    <nav
      aria-label="Primary"
      className="hidden w-56 shrink-0 flex-col gap-1 border-r border-border px-3 py-6 md:flex"
    >
      <div className="mb-6 flex items-center gap-2 px-3">
        <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Inbox className="size-4" />
        </div>
        <span className="font-semibold tracking-tight">Docket</span>
      </div>

      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return item.enabled ? (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        ) : (
          <span
            key={item.href}
            aria-disabled="true"
            title="Coming in a later phase"
            className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground/60"
          >
            <Icon className="size-4" />
            {item.label}
          </span>
        );
      })}
    </nav>
  );
}
