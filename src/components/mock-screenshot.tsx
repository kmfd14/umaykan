import { cn } from "@/lib/utils";

export function MockScreenshot({
  title,
  caption,
  className,
  children,
}: {
  title: string;
  caption?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <div className="mock-chrome">
        <div className="mock-chrome-bar">
          <span className="mock-dot" />
          <span className="mock-dot" />
          <span className="mock-dot" />
          <span className="ml-2 truncate text-xs text-muted-foreground">
            {title}
          </span>
        </div>
        <div className="min-h-[11rem] p-4 text-[color:var(--bahay-ink)]">
          {children}
        </div>
      </div>
      {caption ? (
        <figcaption className="px-1 text-sm leading-relaxed text-foreground/70">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function MockBoardPreview() {
  return (
    <MockScreenshot
      title="bahaylink.app/owner/board"
      caption="Reservation board — inquiry to check-out in one glance."
    >
      <div className="grid grid-cols-3 gap-2 text-[0.65rem]">
        {["Inquiry", "Reserved", "In-house"].map((col, i) => (
          <div key={col} className="rounded-lg bg-muted/70 p-2">
            <p className="mb-2 font-medium tracking-wide text-muted-foreground uppercase">
              {col}
            </p>
            <div
              className="sticky-note mb-2 bg-[color:var(--bahay-sand)]"
              style={{ transform: `rotate(${i % 2 ? 1.5 : -1.2}deg)` }}
            >
              <p className="font-medium">Guest {i + 1}</p>
              <p className="opacity-70">Dec {10 + i}–{12 + i}</p>
            </div>
            {i < 2 ? (
              <div
                className="sticky-note bg-[color:var(--bahay-foam)]"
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
    <MockScreenshot
      title="bahaylink.app/owner/dashboard"
      caption="Today’s arrivals, departures, and open balances."
    >
      <div className="grid grid-cols-3 gap-2">
        {["Arrivals", "Departures", "Balances"].map((label, i) => (
          <div
            key={label}
            className="rounded-xl bg-[color:var(--bahay-mist)] p-3"
          >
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
        {["Mara Reyes · balance due", "Kara Lim · checked in"].map((row) => (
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

export function MockAdminPreview() {
  return (
    <MockScreenshot
      title="bahaylink.app/admin"
      caption="Onboard owners, rotate Make secrets, tune bot voice."
    >
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
          <span>Silong Private Pool</span>
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-primary">
            Active
          </span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
          <span>Bot API key</span>
          <span className="font-mono text-[0.65rem] text-muted-foreground">
            bl_••••••••
          </span>
        </div>
        <div className="rounded-lg bg-[color:var(--bahay-mist)] p-3 leading-relaxed text-muted-foreground">
          Personality: Warm Filipino-English. Confirm dates and pax before
          quoting.
        </div>
      </div>
    </MockScreenshot>
  );
}

export function MockRatesPreview() {
  return (
    <MockScreenshot
      title="bahaylink.app/owner/rates"
      caption="Live pricelist your Facebook bot reads in Make."
    >
      <div className="space-y-2 text-xs">
        <div className="rounded-xl bg-muted/50 px-3 py-3">
          <p className="font-heading text-base">Whole villa</p>
          <p className="text-muted-foreground">Up to 12 · private pool</p>
          <p className="mt-2">
            Weekday <strong>₱9,000</strong> · Weekend <strong>₱12,000</strong>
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
