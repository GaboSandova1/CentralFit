export const PLAN_DURATION_UNITS = ['days', 'months', 'years'] as const;

export type PlanDurationUnit = (typeof PLAN_DURATION_UNITS)[number];

// Subscription calendar dates follow Venezuela time, independent of the API server's timezone.
const PLAN_TIME_ZONE = 'America/Caracas';
const dateTimeFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: PLAN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function getZonedParts(date: Date) {
  const parts = Object.fromEntries(
    dateTimeFormatter.formatToParts(date).map(({ type, value }) => [type, value])
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

function getTimeZoneOffset(date: Date): number {
  const parts = getZonedParts(date);
  const zonedTimeAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  return zonedTimeAsUtc - Math.floor(date.getTime() / 1000) * 1000;
}

function startOfPlanDate(year: number, month: number, day: number): Date {
  const middayUtc = new Date(Date.UTC(year, month, day, 12));
  const offset = getTimeZoneOffset(middayUtc);
  return new Date(Date.UTC(year, month, day) - offset);
}

function endOfPlanDate(year: number, month: number, day: number): Date {
  const nextMidnightAsUtc = Date.UTC(year, month, day + 1);
  const offset = getTimeZoneOffset(new Date(nextMidnightAsUtc - 12 * 60 * 60 * 1000));
  return new Date(nextMidnightAsUtc - offset - 1);
}

export function isPlanDurationUnit(value: unknown): value is PlanDurationUnit {
  return typeof value === 'string' && PLAN_DURATION_UNITS.some((unit) => unit === value);
}

export function parsePlanStartDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === '') {
    const now = getZonedParts(new Date());
    return startOfPlanDate(now.year, now.month - 1, now.day);
  }
  if (typeof value !== 'string') return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  let year: number;
  let month: number;
  let day: number;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    [year, month, day] = value.split('-').map(Number);
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return null;
    }
  } else {
    const parts = getZonedParts(parsed);
    year = parts.year;
    month = parts.month;
    day = parts.day;
  }

  return startOfPlanDate(year, month - 1, day);
}

export function calculatePlanEndDate(
  startDate: Date,
  durationValue: number,
  durationUnit: string
): Date {
  const start = getZonedParts(startDate);
  const year = start.year;
  const month = start.month - 1;
  const day = start.day;

  let endYear = year;
  let endMonth = month;
  let endDay = day;

  if (durationUnit === 'days') {
    const end = new Date(Date.UTC(year, month, day + durationValue - 1));
    endYear = end.getUTCFullYear();
    endMonth = end.getUTCMonth();
    endDay = end.getUTCDate();
  } else if (durationUnit === 'months' || durationUnit === 'years') {
    if (durationUnit === 'months') {
      const monthIndex = month + durationValue;
      endYear = year + Math.floor(monthIndex / 12);
      endMonth = monthIndex % 12;
    } else {
      endYear = year + durationValue;
    }
    const lastDayOfMonth = new Date(Date.UTC(endYear, endMonth + 1, 0)).getUTCDate();
    endDay = Math.min(day, lastDayOfMonth);
  } else {
    throw new Error('La unidad de duración del plan no es válida');
  }

  return endOfPlanDate(endYear, endMonth, endDay);
}
