import type { Adapter, AdapterAccount } from "next-auth/adapters";

import { encryptToken } from "@/lib/crypto";

const TOKEN_FIELDS = ["access_token", "refresh_token"] as const;

function encryptAccountTokens(account: AdapterAccount): AdapterAccount {
  const encrypted = { ...account };
  for (const field of TOKEN_FIELDS) {
    const value = encrypted[field];
    if (typeof value === "string" && value.length > 0) {
      encrypted[field] = encryptToken(value);
    }
  }
  return encrypted;
}

/**
 * Wraps an Auth.js adapter so that OAuth access/refresh tokens are
 * AES-256-GCM encrypted before they ever touch the database. Every other
 * adapter method (user/session lookups, etc.) passes through untouched —
 * only `linkAccount`, the single method that persists tokens, is intercepted.
 */
export function withEncryptedTokens(adapter: Adapter): Adapter {
  return {
    ...adapter,
    async linkAccount(account) {
      if (!adapter.linkAccount) {
        throw new Error("Underlying adapter does not implement linkAccount");
      }
      const encrypted = encryptAccountTokens(account);
      await adapter.linkAccount(encrypted);
    },
  };
}
