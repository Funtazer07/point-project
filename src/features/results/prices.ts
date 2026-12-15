import type { Dates } from '../search/dates.ts'
import type { Person, Trip } from '../search/search.ts'
import { demoPrices } from './demo.ts'
import { buildResults, type CityResult, type FlightPrice } from './results.ts'

// Assumption: a date range longer than three months only searches its first three months,
// to keep the number of price requests low.
const MAX_MONTHS = 3

export function searchMonths({ when }: Dates): string[] {
  if (when.kind === 'month') return [when.month]
  const months: string[] = []
  let [year, month] = when.from.slice(0, 7).split('-').map(Number)
  const last = when.until.slice(0, 7)
  while (months.length < MAX_MONTHS) {
    const value = `${year}-${String(month).padStart(2, '0')}`
    months.push(value)
    if (value >= last) break
    month += 1
    if (month > 12) [year, month] = [year + 1, 1]
  }
  return months
}

/** Throws when the function does not answer well; the hook turns that into a sentence. */
export async function fetchPrices(
  origin: string,
  month: string,
  signal?: AbortSignal,
  isDemo = false,
): Promise<FlightPrice[]> {
  if (isDemo) return demoPrices(origin, month)
  // Assumption: a round trip that starts in a month also ends in that month.
  const params = new URLSearchParams({ origin, departure: month, return: month })
  const response = await fetch(`/api/prices?${params}`, { signal })
  if (!response.ok) throw new Error(`The price function answered ${response.status}`)
  const body = (await response.json()) as { prices: FlightPrice[] }
  return body.prices
}

async function pricesOf(person: Person, months: string[], signal?: AbortSignal, isDemo?: boolean) {
  const requests = person.airports.flatMap((airport) =>
    months.map((month) => fetchPrices(airport.code, month, signal, isDemo)),
  )
  return (await Promise.all(requests)).flat()
}

/** Every airport the people fly from is "anywhere" searched once per month. */
export async function loadCities(
  trip: Trip,
  signal?: AbortSignal,
  isDemo = false,
): Promise<CityResult[]> {
  const months = searchMonths(trip.dates)
  const [first, second] = await Promise.all([
    pricesOf(trip.from, months, signal, isDemo),
    pricesOf(trip.to, months, signal, isDemo),
  ])
  const own = [trip.from, trip.to].flatMap((person) => [
    person.city.code,
    ...person.airports.map((airport) => airport.cityCode),
  ])
  return buildResults(first, second, trip.dates, new Set(own))
}
