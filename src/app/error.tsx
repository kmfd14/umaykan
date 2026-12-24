"use client";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;
  return (
    <Empty className="mx-auto my-16 max-w-lg border">
      <EmptyHeader>
        <EmptyTitle>Something went wrong</EmptyTitle>
        <EmptyDescription>
          The page could not load. Try again, or go back and reopen the link.
        </EmptyDescription>
      </EmptyHeader>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </Empty>
  );
}
