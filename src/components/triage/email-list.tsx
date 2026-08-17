import { EmailCard } from "@/components/triage/email-card";
import type { EmailRow } from "@/types";

export function EmailList({ emails }: { emails: EmailRow[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {emails.map((email, index) => (
        <EmailCard key={email.id} email={email} index={index} />
      ))}
    </ul>
  );
}
