"use client";

import { useState, useTransition } from "react";
import {
  actionDeleteBotKnowledge,
  actionRotateBotKey,
  actionRotateWebhookSecret,
  actionTestBotChat,
  actionUpdateBotProfile,
  actionUploadBotKnowledge,
} from "@/app/admin-actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { MessengerRichText } from "@/components/messenger-rich-text";
import type { BotBookingDraft, BotSandboxBookingResult } from "@/lib/bot-booking";
import { formatPhp } from "@/lib/money";
import type { BotUsageSummary } from "@/lib/bot-usage";
import type { BotKnowledgeFile, Resort } from "@/lib/types";
import { toast } from "sonner";

type ChatTurn = { role: "user" | "assistant"; content: string };

function draftStripLabel(pendingDraft: BotBookingDraft | null): string | null {
  if (!pendingDraft) return null;
  const bits: string[] = [];
  if (pendingDraft.preferred_language === "en") bits.push("EN");
  if (pendingDraft.preferred_language === "fil") bits.push("FIL");
  if (pendingDraft.privacy_confirmed) bits.push("Privacy ✓");
  if (pendingDraft.terms_confirmed) bits.push("Terms ✓");
  if (pendingDraft.check_in && pendingDraft.check_out) {
    bits.push(`${pendingDraft.check_in} → ${pendingDraft.check_out}`);
  }
  if (pendingDraft.unit_label) bits.push(pendingDraft.unit_label);
  if (pendingDraft.guests_count != null) {
    bits.push(`${pendingDraft.guests_count} pax`);
  }
  if (pendingDraft.guest_name) bits.push(pendingDraft.guest_name);
  return bits.length ? bits.join(" · ") : null;
}

export function ResortBotAdmin({
  resort,
  knowledgeFiles,
  usageSummary,
}: {
  resort: Resort;
  knowledgeFiles: BotKnowledgeFile[];
  usageSummary: BotUsageSummary;
}) {
  const [pending, startTransition] = useTransition();
  const [revealed, setRevealed] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [pendingDraft, setPendingDraft] = useState<BotBookingDraft | null>(
    null,
  );
  const [lastBooking, setLastBooking] =
    useState<BotSandboxBookingResult | null>(null);
  const [lastMeta, setLastMeta] = useState<{
    mode: "llm" | "local";
    groundedSources: string[];
    chargeLabel: string;
  } | null>(null);
  const draftLabel = draftStripLabel(pendingDraft);

  const markupPercent = (resort.bot_markup_bps ?? 1000) / 100;

  return (
    <Tabs defaultValue="voice">
      <TabsList className="flex h-auto flex-wrap gap-1">
        <TabsTrigger value="voice">Voice</TabsTrigger>
        <TabsTrigger value="knowledge">Knowledge</TabsTrigger>
        <TabsTrigger value="sandbox">Sandbox</TabsTrigger>
        <TabsTrigger value="deploy">Deploy</TabsTrigger>
        <TabsTrigger value="usage">Usage</TabsTrigger>
      </TabsList>

      <TabsContent value="voice" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">Bot Voice</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm
              resort={resort}
              markupPercent={markupPercent}
              pending={pending}
              startTransition={startTransition}
              fields="voice"
            />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="knowledge" className="mt-4 flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">Booking Knowledge</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm
              resort={resort}
              markupPercent={markupPercent}
              pending={pending}
              startTransition={startTransition}
              fields="knowledge"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">Source Files</CardTitle>
            <CardDescription>PDF, Excel, or CSV up to 5 MB</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <form
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                fd.set("resortId", resort.id);
                startTransition(async () => {
                  const result = await actionUploadBotKnowledge(fd);
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("File stored");
                  form.reset();
                });
              }}
            >
              <Field className="flex-1">
                <FieldLabel htmlFor="bot-file">Upload</FieldLabel>
                <Input
                  id="bot-file"
                  name="file"
                  type="file"
                  accept=".pdf,.xls,.xlsx,.csv,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                  required
                />
              </Field>
              <Button type="submit" disabled={pending}>
                Store file
              </Button>
            </form>

            {knowledgeFiles.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No files yet.
              </p>
            ) : (
              <ul className="divide-y divide-border/50 rounded-lg border">
                {knowledgeFiles.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{file.filename}</p>
                      <p className="text-muted-foreground">
                        {(file.byte_size / 1024).toFixed(1)} KB · {file.content_type}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Stored</Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            await actionDeleteBotKnowledge(file.id, resort.id);
                            toast.success("File removed");
                          });
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="sandbox" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">Sandbox Chat</CardTitle>
            <CardDescription>This panel is not Facebook.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex max-h-80 min-h-48 flex-col gap-3 overflow-y-auto rounded-lg border bg-muted/20 p-4">
              {chat.length === 0 ? (
                <p className="m-auto text-center text-sm text-muted-foreground">
                  Try “What is the weekday rate?” then “Who won the election?”
                </p>
              ) : (
                chat.map((turn, i) => (
                  <div
                    key={`${turn.role}-${i}`}
                    className={
                      turn.role === "user"
                        ? "ml-8 rounded-lg bg-card px-3 py-2 text-sm ring-1 ring-border/60"
                        : "mr-8 rounded-lg bg-umay-mist px-3 py-2 text-sm text-umay-ink"
                    }
                  >
                    <p className="mb-1 text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
                      {turn.role === "user" ? "Guest" : "Bot"}
                    </p>
                    <MessengerRichText text={turn.content} />
                  </div>
                ))
              )}
            </div>
            {draftLabel ? (
              <p className="rounded-md border border-dashed bg-muted/30 px-3 py-2 text-xs">
                <span className="font-medium">Draft: </span>
                {draftLabel}
              </p>
            ) : null}
            {lastBooking ? (
              <Alert>
                <AlertTitle>Hold Created</AlertTitle>
                <AlertDescription>
                  Booking {lastBooking.booking_number} · Deposit{" "}
                  {formatPhp(Math.round(lastBooking.deposit_pesos * 100))}
                </AlertDescription>
              </Alert>
            ) : null}
            {lastMeta ? (
              <p className="type-muted text-xs">
                Mode: {lastMeta.mode} · {lastMeta.chargeLabel} · Sources:{" "}
                {lastMeta.groundedSources.join(", ") || "none"}
              </p>
            ) : null}
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                const message = draft.trim();
                if (!message) return;
                setDraft("");
                const nextTranscript = [
                  ...chat,
                  { role: "user" as const, content: message },
                ];
                setChat(nextTranscript);
                startTransition(async () => {
                  const result = await actionTestBotChat({
                    resortId: resort.id,
                    message,
                    transcript: nextTranscript,
                    pendingDraft,
                  });
                  if (!result.ok) {
                    toast.error(result.error);
                    setChat((prev) => [
                      ...prev,
                      {
                        role: "assistant",
                        content: "Sandbox could not reply. Try again.",
                      },
                    ]);
                    return;
                  }
                  setPendingDraft(result.draft);
                  setLastBooking(result.booking);
                  setLastMeta({
                    mode: result.mode,
                    groundedSources: result.groundedSources,
                    chargeLabel: `${formatPhp(result.usage.client_charge_centavos)} billed (${result.usage.prompt_tokens}+${result.usage.completion_tokens} tok)`,
                  });
                  setChat((prev) => [
                    ...prev,
                    { role: "assistant", content: result.reply },
                  ]);
                });
              }}
            >
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message as a guest…"
                className="flex-1"
                disabled={pending}
              />
              <Button type="submit" disabled={pending || !draft.trim()}>
                Send
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={
                  pending ||
                  (chat.length === 0 && !pendingDraft && !lastBooking)
                }
                onClick={() => {
                  // New conversation: reset language + privacy session flags.
                  setChat([]);
                  setLastMeta(null);
                  setPendingDraft(null);
                  setLastBooking(null);
                }}
              >
                Clear
              </Button>
              <p className="type-muted basis-full text-xs sm:basis-auto">
                Clear starts a new chat and resets language and privacy flags.
              </p>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="deploy" className="mt-4 flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">Make Secrets</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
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
                variant="secondary"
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
              Hashes stored only. Keys configured: bot{" "}
              {resort.bot_api_key_hash ? "yes" : "no"}, webhook{" "}
              {resort.webhook_secret_hash ? "yes" : "no"}.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">
              Facebook Deploy Checklist
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-foreground/90">
              <li>Save Voice + Knowledge, then pass Sandbox checks (rates + off-topic refuse).</li>
              <li>Generate bot API key and webhook secret; paste into the Make scenario for this resort.</li>
              <li>
                In Make, connect the client Facebook Page modules so guest
                messages hit your scenario (not this Admin sandbox).
              </li>
              <li>
                Call{" "}
                <code className="rounded bg-muted px-1 text-xs">
                  GET /api/resorts/{resort.slug ?? "slug"}/bot-profile
                </code>{" "}
                and rates with the bot key so Make can read FAQ, terms, and
                guardrails.
              </li>
              <li>
                Test with a Facebook account that has a role on the Page / Meta
                app. Public guests need Meta Advanced Access later.
              </li>
              <li>
                When ready for a native Page webhook path, follow Meta Messenger
                setup:{" "}
                <a
                  className="text-primary underline-offset-4 hover:underline"
                  href="https://developers.facebook.com/docs/messenger-platform/getting-started"
                  target="_blank"
                  rel="noreferrer"
                >
                  Messenger Platform getting started
                </a>
                .
              </li>
            </ol>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="usage" className="mt-4 flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">Usage Markup</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm
              resort={resort}
              markupPercent={markupPercent}
              pending={pending}
              startTransition={startTransition}
              fields="usage"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base capitalize">Usage Ledger</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <UsageStat label="Events" value={String(usageSummary.events)} />
              <UsageStat
                label="Tokens"
                value={`${usageSummary.prompt_tokens + usageSummary.completion_tokens}`}
                detail={`${usageSummary.prompt_tokens} in · ${usageSummary.completion_tokens} out`}
              />
              <UsageStat
                label="Provider Cost"
                value={formatPhp(usageSummary.provider_cost_centavos)}
              />
              <UsageStat
                label="Client Charge"
                value={formatPhp(usageSummary.client_charge_centavos)}
                detail={`Markup ${markupPercent}%`}
              />
            </div>
            {usageSummary.recent.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No events yet. Open Sandbox, send a message, then reload this
                page.
              </p>
            ) : (
              <ul className="divide-y divide-border/50 rounded-lg border text-sm">
                {usageSummary.recent.map((event) => (
                  <li
                    key={event.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium capitalize">
                        {event.channel} · {event.mode}
                      </p>
                      <p className="text-muted-foreground">
                        {event.prompt_tokens}+{event.completion_tokens} tok ·{" "}
                        {event.model || "—"} ·{" "}
                        {String(event.created_at).slice(0, 19).replace("T", " ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">
                        {formatPhp(event.client_charge_centavos)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        cost {formatPhp(event.provider_cost_centavos)} +{" "}
                        {(event.markup_bps / 100).toFixed(1)}%
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

function UsageStat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 px-4 py-3">
      <p className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-heading text-2xl text-accent-foreground">{value}</p>
      {detail ? <p className="type-muted mt-1 text-xs">{detail}</p> : null}
    </div>
  );
}

function ProfileForm({
  resort,
  markupPercent,
  pending,
  startTransition,
  fields,
}: {
  resort: Resort;
  markupPercent: number;
  pending: boolean;
  startTransition: (fn: () => void) => void;
  fields: "voice" | "knowledge" | "usage";
}) {
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        fd.set("resortId", resort.id);
        // Preserve fields not shown on this tab.
        if (fields !== "voice") {
          fd.set("bot_name", resort.bot_name ?? "");
          fd.set("bot_personality", resort.bot_personality);
          fd.set("bot_presentation_notes", resort.bot_presentation_notes);
        }
        if (fields !== "knowledge") {
          fd.set("bot_faq", resort.bot_faq ?? "");
          fd.set("bot_scope_notes", resort.bot_scope_notes ?? "");
          fd.set("terms_and_conditions", resort.terms_and_conditions ?? "");
        }
        if (fields !== "usage") {
          fd.set("bot_markup_percent", String(markupPercent));
        }
        startTransition(async () => {
          const result = await actionUpdateBotProfile(fd);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Bot settings saved");
        });
      }}
    >
      <FieldGroup>
        {fields === "voice" ? (
          <>
            <Field>
              <FieldLabel htmlFor="bot_name">Assistant name</FieldLabel>
              <Input
                id="bot_name"
                name="bot_name"
                defaultValue={resort.bot_name ?? ""}
                placeholder="e.g. Ana, Silong Bot"
                maxLength={80}
              />
              <p className="type-muted mt-1 text-xs">
                Guests see this as the chatbot’s name. Leave blank for a
                generic booking assistant.
              </p>
            </Field>
            <Field>
              <FieldLabel htmlFor="bot_personality">Personality</FieldLabel>
              <Textarea
                id="bot_personality"
                name="bot_personality"
                rows={4}
                defaultValue={resort.bot_personality}
                placeholder="Warm Filipino-English. Confirm dates and pax before quoting."
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="bot_presentation_notes">
                Presentation Notes
              </FieldLabel>
              <Textarea
                id="bot_presentation_notes"
                name="bot_presentation_notes"
                rows={4}
                defaultValue={resort.bot_presentation_notes}
                placeholder="Highlight the private pool, weekday discounts, deposit rule…"
              />
            </Field>
          </>
        ) : null}
        {fields === "knowledge" ? (
          <>
            <Field>
              <FieldLabel htmlFor="bot_faq">Faq</FieldLabel>
              <Textarea
                id="bot_faq"
                name="bot_faq"
                rows={6}
                defaultValue={resort.bot_faq ?? ""}
                placeholder="Q: What time is check-in?&#10;A: 2:00 PM…"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="terms_and_conditions">
                Terms And Conditions
              </FieldLabel>
              <Textarea
                id="terms_and_conditions"
                name="terms_and_conditions"
                rows={6}
                defaultValue={resort.terms_and_conditions ?? ""}
                placeholder="Guest-facing terms the bot may quote."
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="bot_scope_notes">Scope Notes</FieldLabel>
              <Textarea
                id="bot_scope_notes"
                name="bot_scope_notes"
                rows={3}
                defaultValue={resort.bot_scope_notes ?? ""}
                placeholder="Extra stay-on-booking rules for this property."
              />
            </Field>
          </>
        ) : null}
        {fields === "usage" ? (
          <Field>
            <FieldLabel htmlFor="bot_markup_percent">Markup Percent</FieldLabel>
            <Input
              id="bot_markup_percent"
              name="bot_markup_percent"
              type="number"
              min={0}
              max={100}
              step={0.1}
              defaultValue={markupPercent}
            />
            <p className="type-muted mt-2 text-xs">
              Example: 10 means bill the client 10% above pooled API cost.
            </p>
          </Field>
        ) : null}
      </FieldGroup>
      <Button type="submit" disabled={pending} className="w-fit">
        Save
      </Button>
    </form>
  );
}
