export const instant = false;

import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getResortBySlug } from "@/lib/resorts";
import { isReservedSlug } from "@/lib/slugs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (isReservedSlug(slug)) return {};
  const resort = await getResortBySlug(slug);
  if (!resort) return {};
  return {
    title: `Terms — ${resort.name}`,
    description: `House terms and conditions for ${resort.name}`,
  };
}

export default async function ResortTermsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  if (isReservedSlug(slug)) notFound();
  const resort = await getResortBySlug(slug);
  if (!resort) notFound();

  const terms = resort.terms_and_conditions.trim();

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-12 sm:px-6">
      <p className="type-eyebrow text-primary">House terms</p>
      <Card className="mt-4 ring-foreground/8">
        <CardHeader className="border-b [.border-b]:pb-4">
          <CardTitle className="font-heading text-2xl tracking-tight text-accent-foreground sm:text-3xl">
            {resort.name}
          </CardTitle>
          <CardDescription>
            Read these terms before confirming your booking hold.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {terms ? (
            <div className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
              {terms}
            </div>
          ) : (
            <p className="type-muted">
              Terms are not published yet. Message the owner before you book.
            </p>
          )}
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2 border-t [.border-t]:pt-4">
          <Button asChild variant="outline">
            <Link href={`/${resort.slug}`}>Back to {resort.name}</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/${resort.slug}/book`}>Book stay</Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
