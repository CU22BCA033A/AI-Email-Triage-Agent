import { DrizzleAdapter } from "@auth/drizzle-adapter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { accounts, sessions, users, verificationTokens } from "@/lib/db/schema";
import { withEncryptedTokens } from "@/lib/auth-adapter";
import { encryptToken } from "@/lib/crypto";

// Least-privilege Gmail scopes: read + compose/draft only. Never request
// gmail.modify or full mail.google.com — this agent drafts, it never sends
// or deletes on its own.
const GMAIL_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.compose",
].join(" ");

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: withEncryptedTokens(
    DrizzleAdapter(db, {
      usersTable: users,
      accountsTable: accounts,
      sessionsTable: sessions,
      verificationTokensTable: verificationTokens,
    }),
  ),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          scope: GMAIL_SCOPES,
          access_type: "offline",
          // Forces Google to return a refresh_token on every consent,
          // not just the first — otherwise re-auth after revocation breaks sync.
          prompt: "consent",
        },
      },
    }),
  ],
  session: { strategy: "database" },
  pages: {
    signIn: "/sign-in",
  },
  trustHost: true,
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  callbacks: {
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
  events: {
    // Google only returns a refresh_token on repeat sign-ins because we
    // force `prompt: "consent"` above. The adapter's linkAccount only runs
    // on the very first link, so subsequent sign-ins are re-synced here.
    async signIn({ account }) {
      if (!account || account.provider !== "google") return;
      if (!account.access_token) return;

      await db
        .update(accounts)
        .set({
          access_token: encryptToken(account.access_token),
          refresh_token: account.refresh_token
            ? encryptToken(account.refresh_token)
            : undefined,
          expires_at: account.expires_at,
          scope: account.scope,
          token_type: account.token_type,
          id_token: account.id_token,
        })
        .where(
          and(
            eq(accounts.provider, "google"),
            eq(accounts.providerAccountId, account.providerAccountId),
          ),
        );
    },
  },
});
