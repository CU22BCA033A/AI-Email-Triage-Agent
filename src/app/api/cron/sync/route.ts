import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { accounts } from "@/lib/db/schema";
import { syncUserMail } from "@/lib/gmail/sync";

/**
 * Vercel Cron entrypoint (see vercel.json). Syncs every user with a
 * connected Google account. Protected by CRON_SECRET so it can't be
 * triggered by anyone who finds the URL.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const connectedAccounts = await db
    .select({ userId: accounts.userId })
    .from(accounts)
    .where(eq(accounts.provider, "google"));

  const uniqueUserIds = [...new Set(connectedAccounts.map((a) => a.userId))];

  const results = await Promise.all(
    uniqueUserIds.map(async (userId) => ({
      userId,
      ...(await syncUserMail(userId)),
    })),
  );

  return NextResponse.json({ syncedUsers: results.length, results });
}
