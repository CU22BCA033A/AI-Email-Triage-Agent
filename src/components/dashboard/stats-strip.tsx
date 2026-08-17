import { formatDistanceToNow } from "date-fns";
import { Clock, Inbox, MailOpen } from "lucide-react";

import { Card } from "@/components/ui/card";
import { AnimatedCounter } from "@/components/dashboard/animated-counter";

export function StatsStrip({
  total,
  unread,
  lastSyncedAt,
}: {
  total: number;
  unread: number;
  lastSyncedAt: Date | null;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Card className="gap-1 p-4 py-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Inbox className="size-4" />
          <span className="text-xs font-medium uppercase tracking-wide">
            Synced
          </span>
        </div>
        <p className="text-2xl font-semibold tabular-nums">
          <AnimatedCounter value={total} />
        </p>
      </Card>

      <Card className="gap-1 p-4 py-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <MailOpen className="size-4" />
          <span className="text-xs font-medium uppercase tracking-wide">
            Unread
          </span>
        </div>
        <p className="text-2xl font-semibold tabular-nums">
          <AnimatedCounter value={unread} />
        </p>
      </Card>

      <Card className="col-span-2 gap-1 p-4 py-4 sm:col-span-1">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="size-4" />
          <span className="text-xs font-medium uppercase tracking-wide">
            Last synced
          </span>
        </div>
        <p className="font-mono text-sm text-foreground">
          {lastSyncedAt
            ? formatDistanceToNow(lastSyncedAt, { addSuffix: true })
            : "never yet"}
        </p>
      </Card>
    </div>
  );
}
