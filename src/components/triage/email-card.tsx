"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { motion } from "framer-motion";

import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { EmailRow } from "@/types";

function initialsFor(name: string | null, email: string): string {
  const source = name?.trim() || email;
  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function EmailCard({
  email,
  index = 0,
}: {
  email: EmailRow;
  index?: number;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
      className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/40"
      aria-label={`Email from ${email.fromName ?? email.fromEmail}, subject ${email.subject}`}
    >
      <Avatar className="mt-0.5 size-9 shrink-0">
        <AvatarFallback className="text-xs">
          {initialsFor(email.fromName, email.fromEmail)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {email.isUnread ? (
            <span
              className="size-2 shrink-0 rounded-full bg-primary"
              aria-label="Unread"
            />
          ) : null}
          <span className="truncate text-sm font-medium">
            {email.fromName || email.fromEmail}
          </span>
          <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
            {formatDistanceToNowStrict(email.receivedAt, { addSuffix: true })}
          </span>
        </div>
        <p className="mt-0.5 truncate text-sm text-foreground">{email.subject}</p>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {email.snippet}
        </p>
      </div>

      <Badge variant="outline" className="mt-0.5 shrink-0 text-muted-foreground">
        Unclassified
      </Badge>
    </motion.li>
  );
}
