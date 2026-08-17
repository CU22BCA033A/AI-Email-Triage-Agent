import { Leaf } from "lucide-react";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-24 text-center">
      <Leaf className="size-8 text-category-fyi" />
      <p className="text-base font-medium">Inbox is calm right now 🌿</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        Nothing synced yet. Hit &ldquo;Sync now&rdquo; to pull in your recent
        mail, or just wait for the next scheduled sync.
      </p>
    </div>
  );
}
