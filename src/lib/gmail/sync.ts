import { eq } from "drizzle-orm";
import type { gmail_v1 } from "googleapis";

import { db } from "@/lib/db";
import { emails, syncState } from "@/lib/db/schema";
import { sanitizeEmailBody } from "@/lib/sanitizer";
import { getGmailClientForUser } from "./client";

const MAX_MESSAGES_PER_SYNC = 25;

function getHeader(
  headers: gmail_v1.Schema$MessagePartHeader[] | undefined,
  name: string,
): string | undefined {
  return headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())
    ?.value ?? undefined;
}

function decodeBase64Url(data: string): string {
  return Buffer.from(data, "base64url").toString("utf-8");
}

/** Recursively walks a (possibly multipart) Gmail message payload for body content. */
function extractBody(part: gmail_v1.Schema$MessagePart | undefined): {
  html?: string;
  text?: string;
} {
  let html: string | undefined;
  let text: string | undefined;

  function walk(p: gmail_v1.Schema$MessagePart) {
    if (p.mimeType === "text/html" && p.body?.data && !html) {
      html = decodeBase64Url(p.body.data);
    } else if (p.mimeType === "text/plain" && p.body?.data && !text) {
      text = decodeBase64Url(p.body.data);
    }
    for (const child of p.parts ?? []) walk(child);
  }

  if (part) walk(part);
  return { html, text };
}

function parseFromHeader(fromHeader: string | undefined): {
  email: string;
  name?: string;
} {
  if (!fromHeader) return { email: "unknown@unknown.invalid" };

  const match = fromHeader.match(/^(?:"?([^"<]*)"?\s*)?<?([^<>\s]+@[^<>\s]+)>?$/);
  if (match?.[2]) {
    const name = match[1]?.trim().replace(/^"|"$/g, "");
    return { email: match[2].trim(), name: name || undefined };
  }
  return { email: fromHeader };
}

export interface SyncResult {
  fetched: number;
  stored: number;
  errors: string[];
}

async function recordSyncState(
  userId: string,
  status: "ok" | "partial_error" | "error",
  error?: string,
) {
  await db
    .insert(syncState)
    .values({
      userId,
      lastSyncedAt: new Date(),
      lastSyncStatus: status,
      lastSyncError: error?.slice(0, 2000) ?? null,
    })
    .onConflictDoUpdate({
      target: syncState.userId,
      set: {
        lastSyncedAt: new Date(),
        lastSyncStatus: status,
        lastSyncError: error?.slice(0, 2000) ?? null,
        updatedAt: new Date(),
      },
    });
}

/**
 * Pulls recent inbox messages for a user, sanitizes each body (stripping
 * HTML/scripts/tracking pixels — see lib/sanitizer), and upserts them into
 * Postgres. Classification (Phase 2) happens separately and is never
 * triggered from here, so this stays independently testable/auditable.
 */
export async function syncUserMail(userId: string): Promise<SyncResult> {
  const errors: string[] = [];
  let fetched = 0;
  let stored = 0;

  try {
    const gmail = await getGmailClientForUser(userId);

    const list = await gmail.users.messages.list({
      userId: "me",
      q: "in:inbox",
      maxResults: MAX_MESSAGES_PER_SYNC,
    });

    const messageRefs = list.data.messages ?? [];
    fetched = messageRefs.length;

    for (const ref of messageRefs) {
      if (!ref.id) continue;

      try {
        const { data: message } = await gmail.users.messages.get({
          userId: "me",
          id: ref.id,
          format: "full",
        });

        const headers = message.payload?.headers;
        const { email: fromEmail, name: fromName } = parseFromHeader(
          getHeader(headers, "From"),
        );
        const subject = getHeader(headers, "Subject") ?? "(no subject)";
        const listUnsubscribe = getHeader(headers, "List-Unsubscribe");
        const dateHeader = getHeader(headers, "Date");
        const receivedAt = dateHeader
          ? new Date(dateHeader)
          : new Date(Number(message.internalDate ?? Date.now()));

        const { html, text } = extractBody(message.payload);
        const sanitized = sanitizeEmailBody(html ?? text ?? message.snippet ?? "");
        const isUnread = message.labelIds?.includes("UNREAD") ?? false;

        await db
          .insert(emails)
          .values({
            userId,
            gmailId: ref.id,
            threadId: message.threadId ?? ref.id,
            fromEmail,
            fromName,
            subject,
            snippet: message.snippet ?? "",
            sanitizedBody: sanitized.text,
            listUnsubscribe,
            receivedAt,
            isUnread,
          })
          .onConflictDoUpdate({
            target: [emails.userId, emails.gmailId],
            set: {
              snippet: message.snippet ?? "",
              sanitizedBody: sanitized.text,
              isUnread,
              updatedAt: new Date(),
            },
          });

        stored += 1;
      } catch (err) {
        errors.push(
          `message ${ref.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    await recordSyncState(userId, errors.length ? "partial_error" : "ok", errors.join("; "));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    errors.push(message);
    await recordSyncState(userId, "error", message);
  }

  return { fetched, stored, errors };
}

export async function getSyncState(userId: string) {
  const [state] = await db
    .select()
    .from(syncState)
    .where(eq(syncState.userId, userId))
    .limit(1);
  return state ?? null;
}
