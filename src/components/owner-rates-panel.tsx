"use client";

import { useState, useTransition } from "react";
import {
  actionCreateRate,
  actionDeactivateRate,
} from "@/app/owner-console-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPhp } from "@/lib/money";
import type { RateItem } from "@/lib/types";
import { toast } from "sonner";

export function OwnerRatesPanel({ rates }: { rates: RateItem[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add rate</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              setError(null);
              startTransition(async () => {
                const result = await actionCreateRate(fd);
                if (!result.ok) {
                  setError(result.error);
                  return;
                }
                toast.success("Rate added");
                e.currentTarget.reset();
              });
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">Name</FieldLabel>
                <Input id="name" name="name" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="capacity">Capacity</FieldLabel>
                <Input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min={1}
                  defaultValue={12}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="weekdayPesos">Weekday ₱</FieldLabel>
                <Input
                  id="weekdayPesos"
                  name="weekdayPesos"
                  type="number"
                  min={0}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="weekendPesos">Weekend ₱</FieldLabel>
                <Input
                  id="weekendPesos"
                  name="weekendPesos"
                  type="number"
                  min={0}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="description">Description</FieldLabel>
                <Input id="description" name="description" />
              </Field>
            </FieldGroup>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" disabled={pending}>
              Add rate
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Package</TableHead>
              <TableHead>Pax</TableHead>
              <TableHead>Weekday</TableHead>
              <TableHead>Weekend</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rates.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="h-28 whitespace-normal px-4 text-center text-muted-foreground"
                >
                  No packages yet. Add a rate above to fill this list.
                </TableCell>
              </TableRow>
            ) : (
              rates.map((rate) => (
                <TableRow key={rate.id}>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{rate.name}</span>
                      {rate.description ? (
                        <span className="type-muted">{rate.description}</span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>{rate.capacity}</TableCell>
                  <TableCell>{formatPhp(rate.weekday_rate_centavos)}</TableCell>
                  <TableCell>{formatPhp(rate.weekend_rate_centavos)}</TableCell>
                  <TableCell>
                    <Badge variant={rate.active ? "secondary" : "outline"}>
                      {rate.active ? "Active" : "Off"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {rate.active ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            await actionDeactivateRate(rate.id);
                            toast.success("Rate deactivated");
                          });
                        }}
                      >
                        Deactivate
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
