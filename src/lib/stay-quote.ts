const YMD = /^\d{4}-\d{2}-\d{2}$/;

export type StayQuote = {
  nights: number;
  weekdayNights: number;
  weekendNights: number;
  total: number;
  deposit: number;
};

export function isYmd(value: string): boolean {
  if (!YMD.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month! - 1 &&
    date.getUTCDate() === day
  );
}

/** Calendar weekday for a YYYY-MM-DD stay night. 0 = Sunday. */
export function weekdayOfYmd(ymd: string): number {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay();
}

/** Friday and Saturday nights use the weekend rate. */
export function isWeekendNight(ymd: string): boolean {
  const weekday = weekdayOfYmd(ymd);
  return weekday === 5 || weekday === 6;
}

export function nightsBetweenYmd(checkIn: string, checkOut: string): number {
  if (!isYmd(checkIn) || !isYmd(checkOut)) return 0;
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

function addDaysYmd(ymd: string, days: number): string {
  const start = Date.parse(`${ymd}T00:00:00Z`);
  return new Date(start + days * 86_400_000).toISOString().slice(0, 10);
}

export function quoteStay(input: {
  checkIn: string;
  checkOut: string;
  weekdayCentavos: number;
  weekendCentavos: number;
}): StayQuote | null {
  const nights = nightsBetweenYmd(input.checkIn, input.checkOut);
  if (nights < 1) return null;

  let weekdayNights = 0;
  let weekendNights = 0;
  let total = 0;
  for (let i = 0; i < nights; i++) {
    const night = addDaysYmd(input.checkIn, i);
    if (isWeekendNight(night)) {
      weekendNights += 1;
      total += input.weekendCentavos;
    } else {
      weekdayNights += 1;
      total += input.weekdayCentavos;
    }
  }

  return {
    nights,
    weekdayNights,
    weekendNights,
    total,
    deposit: Math.max(Math.round(total / 2), 1),
  };
}
