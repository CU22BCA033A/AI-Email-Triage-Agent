import { NextResponse } from "next/server";

import { requireUserId } from "@/lib/require-user";
import { syncUserMail } from "@/lib/gmail/sync";

/** Manual "sync now" trigger, fired from the dashboard. */
export async function POST() {
  const result = await requireUserId();
  if ("response" in result) return result.response;

  try {
    const summary = await syncUserMail(result.userId);
    return NextResponse.json(summary);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
