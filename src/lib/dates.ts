export function formatStayRange(checkIn: string, checkOut: string): string {
  const start = parseManilaDate(checkIn);
  const end = parseManilaDate(checkOut);
  const sameYear =
    start.toLocaleString("en-CA", {
      timeZone: "Asia/Manila",
      year: "numeric",
    }) ===
    end.toLocaleString("en-CA", {
      timeZone: "Asia/Manila",
      year: "numeric",
    });

  const dayMonth = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
  const withYear = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });

  if (sameYear) {
    return `${dayMonth.format(start)} to ${withYear.format(end)}`;
  }
  return `${withYear.format(start)} to ${withYear.format(end)}`;
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const start = parseManilaDate(checkIn).getTime();
  const end = parseManilaDate(checkOut).getTime();
  return Math.max(1, Math.round((end - start) / 86_400_000));
}

function parseManilaDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00+08:00`);
}

/** Today's calendar date in Asia/Manila as YYYY-MM-DD. */
export function manilaTodayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Add whole days to a YYYY-MM-DD calendar date (Manila). */
export function addDaysIso(isoDate: string, days: number): string {
  const base = parseManilaDate(isoDate);
  base.setTime(base.getTime() + days * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(base);
}
