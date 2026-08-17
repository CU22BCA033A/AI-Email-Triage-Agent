"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SyncButton() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "syncing">("idle");

  async function handleSync() {
    setStatus("syncing");
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error ?? "Sync failed");
      }

      toast.success(
        `Synced ${data.stored} of ${data.fetched} recent emails.`,
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setStatus("idle");
    }
  }

  return (
    <div className="flex items-center gap-3">
      {status === "syncing" ? (
        <span className="text-sm text-muted-foreground" role="status" aria-live="polite">
          Reading your inbox…
        </span>
      ) : null}
      <Button onClick={handleSync} disabled={status === "syncing"} variant="secondary">
        <RefreshCw className={cn("size-4", status === "syncing" && "animate-spin")} />
        {status === "syncing" ? "Syncing…" : "Sync now"}
      </Button>
    </div>
  );
}
