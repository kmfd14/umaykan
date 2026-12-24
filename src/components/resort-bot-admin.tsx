"use client";

import { useState, useTransition } from "react";
import {
  actionRotateBotKey,
  actionRotateWebhookSecret,
  actionUpdateBotProfile,
} from "@/app/admin-actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export function ResortBotAdmin({
  resort,
}: {
  resort: {
    id: string;
    bot_personality: string;
    bot_presentation_notes: string;
    botConfigured: boolean;
    webhookConfigured: boolean;
  };
}) {
  const [pending, startTransition] = useTransition();
  const [revealed, setRevealed] = useState<string | null>(null);

  return (
    <Tabs defaultValue="bot">
      <TabsList>
        <TabsTrigger value="bot">Bot personality</TabsTrigger>
        <TabsTrigger value="secrets">Make secrets</TabsTrigger>
      </TabsList>
      <TabsContent value="bot" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Presentation for AI</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                fd.set("resortId", resort.id);
                startTransition(async () => {
                  await actionUpdateBotProfile(fd);
                  toast.success("Bot profile saved");
                });
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="bot_personality">Personality</FieldLabel>
                  <Textarea
                    id="bot_personality"
                    name="bot_personality"
                    rows={4}
                    defaultValue={resort.bot_personality}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="bot_presentation_notes">
                    Presentation notes
                  </FieldLabel>
                  <Textarea
                    id="bot_presentation_notes"
                    name="bot_presentation_notes"
                    rows={4}
                    defaultValue={resort.bot_presentation_notes}
                  />
                </Field>
              </FieldGroup>
              <Button
                type="submit"
                size="lg"
                className="h-11 px-5 text-base"
                disabled={pending}
              >
                Save bot profile
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="secrets" className="mt-4 flex flex-col gap-4">
        {revealed ? (
          <Alert>
            <AlertTitle>Copy now (shown once)</AlertTitle>
            <AlertDescription className="font-mono break-all">
              {revealed}
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            size="lg"
            className="h-11 px-5 text-base"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const result = await actionRotateBotKey(resort.id);
                if (result.ok) {
                  setRevealed(result.plaintext);
                  toast.success("Bot API key rotated");
                }
              });
            }}
          >
            Generate bot API key
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            className="h-11 px-5 text-base"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const result = await actionRotateWebhookSecret(resort.id);
                if (result.ok) {
                  setRevealed(result.plaintext);
                  toast.success("Webhook secret rotated");
                }
              });
            }}
          >
            Generate webhook secret
          </Button>
        </div>
        <p className="type-muted">
          Hashes stored only. Put the plaintext into Make. Keys configured: bot{" "}
          {resort.botConfigured ? "yes" : "no"}, webhook{" "}
          {resort.webhookConfigured ? "yes" : "no"}.
        </p>
      </TabsContent>
    </Tabs>
  );
}
