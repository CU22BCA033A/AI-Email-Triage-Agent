import type { emails } from "@/lib/db/schema";

export type EmailRow = typeof emails.$inferSelect;
