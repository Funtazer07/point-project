export const MIN_NIGHTS = 1
export const MAX_NIGHTS = 7

// Assumption: prices only exist for the coming year, so the month list covers 12 months.
const MONTHS_AHEAD = 12

// Assumption: most trips are a weekend, so two nights is the starting choice.
const DEFAULT_NIGHTS = 2

export type When = { kind: 'month'; month: string } | { kind: 'range'; from: string; until: string }

export type Dates = { when: When; nights: number }

export type DatesInput = {
  kind: 'month' | 'range'
  month: string
  from: string
  until: string
  nights: number
}

export type MonthOption = { value: string; label: string }

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function monthOptions(today: Date): MonthOption[] {
  return Array.from({ length: MONTHS_AHEAD }, (_, index) => {
    const first = new Date(today.getFullYear(), today.getMonth() + index, 1)
    return {
      value: toIsoDate(first).slice(0, 7),
      label: first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    }
  })
}

export function initialInput(today: Date): DatesInput {
  return {
    kind: 'month',
    month: monthOptions(today)[0].value,
    from: '',
    until: '',
    nights: DEFAULT_NIGHTS,
  }
}

function daysBetween(from: string, until: string): number {
  return (Date.parse(until) - Date.parse(from)) / 86_400_000
}

export function nightsLabel(nights: number): string {
  return nights === 1 ? '1 night' : `${nights} nights`
}

export function checkRange(
  from: string,
  until: string,
  nights: number,
  today: Date,
): string | null {
  if (!from) return 'Enter the earliest day you can leave.'
  if (!until) return 'Enter the latest day you can come back.'
  if (from < toIsoDate(today)) return 'The earliest day is in the past. Pick today or a later day.'
  if (until < from) return 'The latest day to come back is before the earliest day to leave.'
  if (daysBetween(from, until) < nights) {
    return `These dates are too short for ${nightsLabel(nights)}. Make the period longer or choose fewer nights.`
  }
  return null
}

/** Turns saved dates back into form values, so the form can start where the last search ended. */
export function toInput({ when, nights }: Dates, today: Date): DatesInput {
  const start = initialInput(today)
  if (when.kind === 'month') return { ...start, month: when.month, nights }
  return { ...start, kind: 'range', from: when.from, until: when.until, nights }
}

export function toDates(input: DatesInput, today: Date): Dates | null {
  if (input.kind === 'month') {
    return { when: { kind: 'month', month: input.month }, nights: input.nights }
  }
  if (checkRange(input.from, input.until, input.nights, today)) return null
  return { when: { kind: 'range', from: input.from, until: input.until }, nights: input.nights }
}

function formatDay(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function describeDates({ when, nights }: Dates): string {
  const text =
    when.kind === 'month'
      ? `Any time in ${new Date(`${when.month}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`
      : `Between ${formatDay(when.from)} and ${formatDay(when.until)}`
  return `${text}, ${nightsLabel(nights)}`
}
