"use client";

import { useState, useTransition } from "react";
import { actionCreateOwner } from "@/app/admin-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";

export function CreateOwnerForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <Card className="rounded-2xl">
      <CardHeader className="gap-2">
        <CardTitle className="font-heading text-2xl">Create owner</CardTitle>
        <CardDescription className="text-base">
          A temporary password is generated and emailed via Resend when{" "}
          <code className="text-xs">RESEND_API_KEY</code> is set. Locally, the
          temp password is shown once in the toast.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            setError(null);
            startTransition(async () => {
              const result = await actionCreateOwner(fd);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              if (result.emailSent) {
                toast.success("Owner created. Invite email sent");
              } else if ("tempPassword" in result && result.tempPassword) {
                toast.success(
                  `Owner created. Temp password (copy now): ${result.tempPassword}`,
                  { duration: 20_000 },
                );
                if ("emailError" in result && result.emailError) {
                  toast.error(`Email failed: ${result.emailError}`);
                }
              } else {
                toast.success("Owner created");
              }
              form.reset();
            });
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                name="name"
                required
                className="h-11 text-base md:text-base"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                required
                className="h-11 text-base md:text-base"
              />
            </Field>
          </FieldGroup>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" size="lg" className="h-11 px-5 text-base" disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Create owner &amp; send invite
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
