import { relations, sql } from "drizzle-orm";
import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

// ---------------------------------------------------------------------------
// Auth.js tables (shape required by @auth/drizzle-adapter)
// ---------------------------------------------------------------------------

export const users = pgTable("user", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const accounts = pgTable(
  "account",
  {
    userId: uuid("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    // access_token / refresh_token are stored AES-GCM encrypted at rest
    // (see lib/crypto.ts) — never persisted or logged in plaintext.
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  ],
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: uuid("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })],
);

// ---------------------------------------------------------------------------
// Docket domain tables
// ---------------------------------------------------------------------------

export const emailCategoryEnum = pgEnum("email_category", [
  "urgent",
  "action_needed",
  "newsletter",
  "spam",
  "fyi",
]);

export const emailStatusEnum = pgEnum("email_status", [
  "new",
  "reviewed",
  "needs_reply",
  "snoozed",
  "archived",
  "dismissed",
]);

export const draftStatusEnum = pgEnum("draft_status", [
  "suggested",
  "edited",
  "sent",
  "discarded",
]);

export const ruleMatchTypeEnum = pgEnum("rule_match_type", [
  "sender_email",
  "sender_domain",
]);

export const ruleActionEnum = pgEnum("rule_action", [
  "always_urgent",
  "always_action_needed",
  "always_newsletter",
  "always_spam",
  "always_fyi",
]);

export const emails = pgTable(
  "email",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gmailId: text("gmail_id").notNull(),
    threadId: text("thread_id").notNull(),

    fromEmail: text("from_email").notNull(),
    fromName: text("from_name"),
    subject: text("subject").notNull().default(""),
    snippet: text("snippet").notNull().default(""),
    // Plain-text body after the sanitizer has stripped HTML/scripts/tracking
    // pixels. This — not raw Gmail HTML — is what ever reaches the LLM.
    sanitizedBody: text("sanitized_body").notNull().default(""),
    listUnsubscribe: text("list_unsubscribe"),

    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
    isUnread: boolean("is_unread").notNull().default(true),

    category: emailCategoryEnum("category"),
    confidence: real("confidence"),
    classificationReason: text("classification_reason"),
    sentiment: text("sentiment"),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }),
    ruleApplied: uuid("rule_applied"),

    status: emailStatusEnum("status").notNull().default("new"),
    snoozedUntil: timestamp("snoozed_until", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (email) => [uniqueIndex("email_user_gmail_id_idx").on(email.userId, email.gmailId)],
);

export const drafts = pgTable("draft", {
  id: uuid("id").primaryKey().defaultRandom(),
  emailId: uuid("email_id")
    .notNull()
    .references(() => emails.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  originalBody: text("original_body").notNull(),
  status: draftStatusEnum("status").notNull().default("suggested"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
});

export const rules = pgTable("rule", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  matchType: ruleMatchTypeEnum("match_type").notNull(),
  matchValue: text("match_value").notNull(),
  action: ruleActionEnum("action").notNull(),
  label: text("label"),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const corrections = pgTable("correction", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  emailId: uuid("email_id")
    .notNull()
    .references(() => emails.id, { onDelete: "cascade" }),
  previousCategory: emailCategoryEnum("previous_category"),
  correctedCategory: emailCategoryEnum("corrected_category").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const knowledgeBaseEntries = pgTable("knowledge_base_entry", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  topic: text("topic").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const replyStyleSamples = pgTable("reply_style_sample", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  sampleText: text("sample_text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const syncState = pgTable("sync_state", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  lastHistoryId: text("last_history_id"),
  lastSyncStatus: text("last_sync_status"),
  lastSyncError: text("last_sync_error"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

export const usersRelations = relations(users, ({ many, one }) => ({
  accounts: many(accounts),
  emails: many(emails),
  rules: many(rules),
  syncState: one(syncState, {
    fields: [users.id],
    references: [syncState.userId],
  }),
}));

export const emailsRelations = relations(emails, ({ one, many }) => ({
  user: one(users, { fields: [emails.userId], references: [users.id] }),
  drafts: many(drafts),
}));

export const draftsRelations = relations(drafts, ({ one }) => ({
  email: one(emails, { fields: [drafts.emailId], references: [emails.id] }),
}));

export const sqlNow = sql`now()`;
