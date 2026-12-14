import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function MockScreenshot({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure className={cn("flex flex-col", className)}>
      <div className="mock-chrome">
        <div className="mock-chrome-bar">
          <span className="mock-dot" />
          <span className="mock-dot" />
          <span className="mock-dot" />
          <span className="ml-2 truncate text-xs text-muted-foreground">
            {title}
          </span>
        </div>
        <div className="min-h-[11rem] p-4 text-umay-ink">{children}</div>
      </div>
    </figure>
  );
}

export function MockBoardPreview() {
  return (
    <MockScreenshot title="umaykan.ai/owner/board">
      <div className="grid grid-cols-3 gap-2 text-[0.65rem]">
        {["Inquiry", "Reserved", "In-house"].map((col, i) => (
          <div key={col} className="rounded-lg bg-muted/70 p-2">
            <p className="mb-2 font-medium tracking-wide text-muted-foreground uppercase">
              {col}
            </p>
            <div
              className="sticky-note mb-2 bg-umay-sand"
              style={{ transform: `rotate(${i % 2 ? 1.5 : -1.2}deg)` }}
            >
              <p className="font-medium">Guest {i + 1}</p>
              <p className="opacity-70">
                Dec {10 + i}–{12 + i}
              </p>
            </div>
            {i < 2 ? (
              <div
                className="sticky-note bg-umay-foam"
                style={{ transform: `rotate(${i % 2 ? -1 : 1}deg)` }}
              >
                <p className="font-medium">Waitlist</p>
                <p className="opacity-70">6 pax</p>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </MockScreenshot>
  );
}

export function MockDashboardPreview() {
  return (
    <MockScreenshot title="umaykan.ai/owner/dashboard">
      <div className="grid grid-cols-3 gap-2">
        {["Arrivals", "Departures", "Balances"].map((label, i) => (
          <div key={label} className="rounded-xl bg-umay-mist p-3">
            <p className="text-[0.65rem] tracking-wide text-muted-foreground uppercase">
              {label}
            </p>
            <p className="mt-1 font-heading text-2xl text-accent-foreground">
              {i === 2 ? "₱18k" : String(i + 1)}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {["Mara Reyes, balance due", "Kara Lim, checked in"].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between rounded-lg bg-card px-3 py-2 text-xs ring-1 ring-border/60"
          >
            <span>{row}</span>
            <span className="text-primary">Open</span>
          </div>
        ))}
      </div>
    </MockScreenshot>
  );
}

export function MockOnboardPreview() {
  return (
    <MockScreenshot title="umaykan.ai/admin/owners">
      <div className="space-y-2 text-xs">
        <div className="rounded-lg bg-muted/60 px-3 py-2">
          <p className="text-[0.65rem] tracking-wide text-muted-foreground uppercase">
            New owner
          </p>
          <p className="mt-1 font-medium">Mara Reyes</p>
          <p className="text-muted-foreground">mara@silong.ph</p>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
          <div>
            <p className="font-medium">Silong Private Pool</p>
            <p className="text-muted-foreground">/silong</p>
          </div>
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-primary">
            Active
          </span>
        </div>
      </div>
    </MockScreenshot>
  );
}

export function MockBotPreview() {
  return (
    <MockScreenshot title="umaykan.ai/admin/resorts/silong">
      <div className="space-y-2 text-xs">
        <div className="rounded-lg bg-umay-mist p-3 leading-relaxed">
          <p className="text-[0.65rem] tracking-wide text-muted-foreground uppercase">
            Bot voice
          </p>
          <p className="mt-1 text-muted-foreground">
            Warm Filipino-English. Confirm dates and pax before quoting.
          </p>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
          <span>Bot API key</span>
          <span className="font-mono text-[0.65rem] text-muted-foreground">
            bl_••••••••
          </span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
          <span>Webhook secret</span>
          <span className="font-mono text-[0.65rem] text-muted-foreground">
            wh_••••••••
          </span>
        </div>
      </div>
    </MockScreenshot>
  );
}

export function MockRatesPreview() {
  return (
    <MockScreenshot title="umaykan.ai/owner/rates">
      <div className="space-y-2 text-xs">
        <div className="rounded-xl bg-muted/50 px-3 py-3">
          <p className="font-heading text-base">Whole villa</p>
          <p className="text-muted-foreground">Up to 12, private pool</p>
          <p className="mt-2">
            Weekday <strong>₱9,000</strong>
            <span className="mx-1.5 text-muted-foreground">/</span>
            Weekend <strong>₱12,000</strong>
          </p>
        </div>
        <div className="rounded-xl bg-muted/50 px-3 py-3 opacity-80">
          <p className="font-heading text-base">Weekday midweek special</p>
          <p className="mt-1">
            Weekday <strong>₱8,500</strong>
          </p>
        </div>
      </div>
    </MockScreenshot>
  );
}

export function MockProductionPreview() {
  return (
    <MockScreenshot title="umaykan.ai/silong/book">
      <div className="space-y-2 text-xs">
        <div className="rounded-lg bg-muted/60 px-3 py-2">
          <p className="font-medium">House terms</p>
          <p className="mt-1 text-muted-foreground">Accepted and signed</p>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-umay-mist p-3">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-md bg-white text-[0.55rem] font-medium tracking-wide text-muted-foreground ring-1 ring-border/60">
            QR
          </div>
          <div>
            <p className="font-medium">Deposit due</p>
            <p className="mt-0.5 font-heading text-lg text-accent-foreground">
              ₱4,500
            </p>
            <p className="text-muted-foreground">Waiting for owner confirm</p>
          </div>
        </div>
      </div>
    </MockScreenshot>
  );
}
