import { and, count, desc, eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { emails } from "@/lib/db/schema";
import { getSyncState } from "@/lib/gmail/sync";
import { StatsStrip } from "@/components/dashboard/stats-strip";
import { SyncButton } from "@/components/dashboard/sync-button";
import { EmptyState } from "@/components/dashboard/empty-state";
import { EmailList } from "@/components/triage/email-list";

export default async function InboxPage() {
  const session = await auth();
  const userId = session!.user.id;

  const [rows, [totalRow], [unreadRow], syncState] = await Promise.all([
    db
      .select()
      .from(emails)
      .where(eq(emails.userId, userId))
      .orderBy(desc(emails.receivedAt))
      .limit(50),
    db.select({ value: count() }).from(emails).where(eq(emails.userId, userId)),
    db
      .select({ value: count() })
      .from(emails)
      .where(and(eq(emails.userId, userId), eq(emails.isUnread, true))),
    getSyncState(userId),
  ]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Inbox</h1>
          <p className="text-sm text-muted-foreground">
            Two minutes a day, not a doom-scroll.
          </p>
        </div>
        <SyncButton />
      </div>

      <StatsStrip
        total={totalRow?.value ?? 0}
        unread={unreadRow?.value ?? 0}
        lastSyncedAt={syncState?.lastSyncedAt ?? null}
      />

      {rows.length === 0 ? <EmptyState /> : <EmailList emails={rows} />}
    </div>
  );
}
