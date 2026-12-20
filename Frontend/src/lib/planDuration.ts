export type PlanDurationUnit = 'days' | 'months' | 'years';

export const PLAN_DURATION_UNITS: { value: PlanDurationUnit; label: string }[] = [
  { value: 'days', label: 'Días' },
  { value: 'months', label: 'Meses' },
  { value: 'years', label: 'Años' },
];

export function isPlanDurationUnit(value: string): value is PlanDurationUnit {
  return PLAN_DURATION_UNITS.some((unit) => unit.value === value);
}

export function getCaracasDateInputValue(): string {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const partsByType = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  return `${partsByType.year}-${partsByType.month}-${partsByType.day}`;
}

export function formatPlanDuration(value: number, unit: PlanDurationUnit): string {
  const unitLabels: Record<PlanDurationUnit, [string, string]> = {
    days: ['día', 'días'],
    months: ['mes', 'meses'],
    years: ['año', 'años'],
  };
  const [singular, plural] = unitLabels[unit];
  return `${value} ${value === 1 ? singular : plural}`;
}

export function calculatePlanEndDate(
  startDate: string,
  durationValue: number,
  durationUnit: PlanDurationUnit
): Date | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate);
  if (!parts || !Number.isInteger(durationValue) || durationValue < 1) return null;

  const [, yearString, monthString, dayString] = parts;
  const year = Number(yearString);
  const month = Number(monthString) - 1;
  const day = Number(dayString);
  const start = new Date(year, month, day, 12);

  if (
    start.getFullYear() !== year ||
    start.getMonth() !== month ||
    start.getDate() !== day
  ) {
    return null;
  }

  if (durationUnit === 'days') {
    return new Date(year, month, day + durationValue - 1, 12);
  }

  const targetYear = durationUnit === 'months'
    ? year + Math.floor((month + durationValue) / 12)
    : year + durationValue;
  const targetMonth = durationUnit === 'months'
    ? (month + durationValue) % 12
    : month;
  const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0, 12).getDate();

  return new Date(targetYear, targetMonth, Math.min(day, lastDayOfMonth), 12);
}
