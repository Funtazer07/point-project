import type { Dates } from '../search/dates.ts'
import { allCities, type City } from '../search/search.ts'

/** Jira: about 15 destination cities. */
export const MAX_CITIES = 15

// Assumption: cached round trips are rare, so a stay one night longer or shorter still counts.
const NIGHTS_TOLERANCE = 1

// Assumption: a difference of less than 30 minutes is equally fair, so the price decides.
const GAP_STEP_MINUTES = 30

// Assumption: the return flight uses the same two airports as the outbound flight, because
// the price function only reports the outbound airports.

/** One price from `/api/prices`, only the fields this feature uses. */
/** `durationMinutes` is the travel time of both directions together, waits at transfers included. */
export type FlightPrice = {
  destination: string
  originAirport: string
  destinationAirport: string
  departureAt: string
  returnAt: string | null
  price: number
  transfers: number
  returnTransfers?: number | null
  durationMinutes: number | null
  foundOn: string | null
  link: string
}

export type CityResult = {
  code: string
  name: string
  country: string | null
  first: FlightPrice | null
  second: FlightPrice | null
  total: number | null
  /** Difference in travel time in minutes, or null when a time is missing. */
  gapMinutes: number | null
  /** Nights both people are in the city, or null when there is no pair that meets. */
  togetherNights: number | null
}

const citiesByCode = new Map<string, City>(allCities.map((city) => [city.code, city]))

function dayNumber(isoDate: string): number {
  return Date.parse(isoDate.slice(0, 10)) / 86_400_000
}

export function stayNights(price: FlightPrice): number | null {
  return price.returnAt ? dayNumber(price.returnAt) - dayNumber(price.departureAt) : null
}

export function isInDates(price: FlightPrice, { when, nights }: Dates): boolean {
  const stay = stayNights(price)
  if (stay === null || stay < 1 || Math.abs(stay - nights) > NIGHTS_TOLERANCE) return false
  if (when.kind === 'month') return price.departureAt.startsWith(when.month)
  return (
    price.departureAt.slice(0, 10) >= when.from && (price.returnAt ?? '').slice(0, 10) <= when.until
  )
}

/** Every price per destination city that fits the dates, cheapest first. */
export function pricesPerCity(
  prices: FlightPrice[],
  dates: Dates,
  excluded: Set<string>,
): Map<string, FlightPrice[]> {
  const byCity = new Map<string, FlightPrice[]>()
  for (const price of prices) {
    if (excluded.has(price.destination) || !isInDates(price, dates)) continue
    byCity.set(price.destination, [...(byCity.get(price.destination) ?? []), price])
  }
  for (const list of byCity.values()) list.sort((a, b) => a.price - b.price)
  return byCity
}

/** Nights both trips have in common: from the later arrival to the earlier departure home. */
export function sharedNights(a: FlightPrice, b: FlightPrice): number {
  if (!a.returnAt || !b.returnAt) return 0
  const start = Math.max(dayNumber(a.departureAt), dayNumber(b.departureAt))
  const end = Math.min(dayNumber(a.returnAt), dayNumber(b.returnAt))
  return Math.max(0, end - start)
}

function toResult(
  code: string,
  first: FlightPrice | null,
  second: FlightPrice | null,
  togetherNights: number | null,
): CityResult {
  const city = citiesByCode.get(code)
  const hasBoth = first !== null && second !== null
  const isMatch = hasBoth && togetherNights !== null
  const hasTimes = isMatch && first.durationMinutes !== null && second.durationMinutes !== null
  return {
    code,
    name: city?.name ?? code,
    country: city?.country ?? null,
    first,
    second,
    total: isMatch ? first.price + second.price : null,
    gapMinutes: hasTimes ? Math.abs(first.durationMinutes! - second.durationMinutes!) : null,
    togetherNights,
  }
}

/** 0: a pair that meets, with times, 1: a pair that meets, 2: no pair that meets or one price. */
function group(city: CityResult): number {
  if (city.total === null) return 2
  return city.gapMinutes === null ? 1 : 0
}

function lowestPrice(city: CityResult): number {
  return Math.min(...[city.first, city.second].flatMap((leg) => (leg ? [leg.price] : [])))
}

export function rankCities(cities: CityResult[]): CityResult[] {
  return [...cities].sort((a, b) => {
    const byGroup = group(a) - group(b)
    if (byGroup !== 0) return byGroup
    if (group(a) === 0) {
      const byGap =
        Math.floor(a.gapMinutes! / GAP_STEP_MINUTES) - Math.floor(b.gapMinutes! / GAP_STEP_MINUTES)
      if (byGap !== 0) return byGap
    }
    const byPrice = group(a) === 2 ? lowestPrice(a) - lowestPrice(b) : a.total! - b.total!
    return byPrice !== 0 ? byPrice : a.name.localeCompare(b.name)
  })
}

/** The fairest, then cheapest, pair of trips whose stays overlap for the whole trip length. */
function bestPair(code: string, firsts: FlightPrice[], seconds: FlightPrice[], dates: Dates) {
  const matches = firsts.flatMap((first) =>
    seconds.flatMap((second) => {
      const together = sharedNights(first, second)
      return together >= dates.nights ? [toResult(code, first, second, together)] : []
    }),
  )
  if (matches.length > 0) return rankCities(matches)[0]
  // No pair meets: keep the city and show each person's cheapest trip.
  return toResult(code, firsts[0] ?? null, seconds[0] ?? null, null)
}

export function buildResults(
  firstPrices: FlightPrice[],
  secondPrices: FlightPrice[],
  dates: Dates,
  excluded: Set<string>,
): CityResult[] {
  const first = pricesPerCity(firstPrices, dates, excluded)
  const second = pricesPerCity(secondPrices, dates, excluded)
  const codes = new Set([...first.keys(), ...second.keys()])
  const cities = [...codes].map((code) =>
    bestPair(code, first.get(code) ?? [], second.get(code) ?? [], dates),
  )
  return rankCities(cities).slice(0, MAX_CITIES)
}

function transfersLabel(count: number): string {
  if (count === 0) return 'direct'
  return count === 1 ? '1 transfer' : `${count} transfers`
}

/** "direct both ways" or "1 transfer there, direct back". */
export function describeTransfers(price: FlightPrice): string {
  if (price.returnTransfers == null) return `${transfersLabel(price.transfers)} there`
  if (price.transfers === 0 && price.returnTransfers === 0) return 'direct both ways'
  return `${transfersLabel(price.transfers)} there, ${transfersLabel(price.returnTransfers)} back`
}

/** "Fri 8 Jan" from the date part of a timestamp, without a time zone shift. */
export function describeDay(timestamp: string): string {
  return new Date(`${timestamp.slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/** "checked 3 days ago", or an honest "checked a while ago" when the day is unknown. */
export function describeAge(foundOn: string | null, today: Date): string {
  if (!foundOn) return 'checked a while ago'
  const days = Math.max(0, Math.round(dayNumber(todayIso(today)) - dayNumber(foundOn)))
  if (days === 0) return 'checked today'
  return days === 1 ? 'checked 1 day ago' : `checked ${days} days ago`
}

function todayIso(today: Date): string {
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}
