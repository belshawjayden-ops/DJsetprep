"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-[60dvh] flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
      <AlertTriangle className="size-7 text-risk" />
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Something went wrong</h1>
        <p className="mt-2 max-w-md text-[14px] text-fg-muted">
          Your saved data has not been changed. Try again, and if it keeps happening email belshawjayden@gmail.com
          {error.digest ? ` with code ${error.digest}` : ""}.
        </p>
      </div>
      <div className="flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/" variant="secondary">
          Home
        </ButtonLink>
      </div>
    </main>
  );
}
