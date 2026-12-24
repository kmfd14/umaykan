import Link from "next/link";
import { PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col">
      <PublicNav />
      <Empty className="mx-auto my-16 max-w-lg border">
        <EmptyHeader>
          <EmptyTitle>Page not found</EmptyTitle>
          <EmptyDescription>
            That link does not match a public resort, booking, or console page.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href="/">Back to Umaykan</Link>
        </Button>
      </Empty>
    </main>
  );
}
