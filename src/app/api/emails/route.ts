import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { emails, emailStatusEnum } from "@/lib/db/schema";
import { requireUserId } from "@/lib/require-user";

export async function GET(request: Request) {
  const result = await requireUserId();
  if ("response" in result) return result.response;

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status");

  const conditions = [eq(emails.userId, result.userId)];
  if (
    statusFilter &&
    (emailStatusEnum.enumValues as readonly string[]).includes(statusFilter)
  ) {
    conditions.push(
      eq(emails.status, statusFilter as (typeof emailStatusEnum.enumValues)[number]),
    );
  }

  const rows = await db
    .select()
    .from(emails)
    .where(and(...conditions))
    .orderBy(desc(emails.receivedAt))
    .limit(100);

  return NextResponse.json({ emails: rows });
}
