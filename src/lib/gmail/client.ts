import { and, eq } from "drizzle-orm";
import { google } from "googleapis";
import type { Credentials } from "google-auth-library";

import { db } from "@/lib/db";
import { accounts } from "@/lib/db/schema";
import { decryptToken, encryptToken } from "@/lib/crypto";

async function persistRefreshedTokens(userId: string, tokens: Credentials) {
  const update: Partial<typeof accounts.$inferInsert> = {};

  if (tokens.access_token) update.access_token = encryptToken(tokens.access_token);
  if (tokens.refresh_token) update.refresh_token = encryptToken(tokens.refresh_token);
  if (tokens.expiry_date) update.expires_at = Math.floor(tokens.expiry_date / 1000);

  if (Object.keys(update).length === 0) return;

  await db
    .update(accounts)
    .set(update)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")));
}

/**
 * Builds an authenticated Gmail API client for the given user, decrypting
 * their stored OAuth tokens and transparently refreshing (and re-encrypting
 * + persisting) the access token when it has expired.
 */
export async function getGmailClientForUser(userId: string) {
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
    .limit(1);

  if (!account) {
    throw new Error("No connected Google account for this user.");
  }
  if (!account.refresh_token) {
    throw new Error(
      "No refresh token on file — user must re-authenticate (sign out and sign back in) to grant offline access.",
    );
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );

  oauth2Client.setCredentials({
    access_token: account.access_token ? decryptToken(account.access_token) : undefined,
    refresh_token: decryptToken(account.refresh_token),
    expiry_date: account.expires_at ? account.expires_at * 1000 : undefined,
  });

  oauth2Client.on("tokens", (tokens) => {
    void persistRefreshedTokens(userId, tokens);
  });

  // Triggers a refresh (and the "tokens" event above) if the access token
  // has expired; no-ops otherwise.
  await oauth2Client.getAccessToken();

  return google.gmail({ version: "v1", auth: oauth2Client });
}
