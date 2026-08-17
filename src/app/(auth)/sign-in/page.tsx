import { Inbox, ShieldCheck, Sparkles } from "lucide-react";

import { signIn } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const { callbackUrl } = await searchParams;
  const redirectTo =
    typeof callbackUrl === "string" && callbackUrl.startsWith("/")
      ? callbackUrl
      : "/";

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center text-center">
          <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Inbox className="size-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Docket</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your inbox, triaged. Two minutes a day, not a doom-scroll.
          </p>
        </div>

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo });
          }}
        >
          <Button type="submit" size="lg" className="w-full">
            Continue with Google
          </Button>
        </form>

        <ul className="mt-8 space-y-3 text-sm text-muted-foreground">
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              Read + draft access only — Docket can never send or delete mail
              on its own.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              Every reply is a draft for you to review. Nothing sends without
              your explicit approval.
            </span>
          </li>
        </ul>
      </div>
    </main>
  );
}
