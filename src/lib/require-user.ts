import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

/** Resolves the current session's user id, or returns a 401 response to short-circuit the route. */
export async function requireUserId(): Promise<
  { userId: string } | { response: NextResponse }
> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  return { userId };
}
