export const TRAVELPAYOUTS_URL = 'https://api.travelpayouts.com/aviasales/v3/prices_for_dates'
export const AVIASALES_BASE = 'https://www.aviasales.com'
export const CACHE_SECONDS = 24 * 60 * 60

export type PriceQuery = {
  origin: string
  destination?: string
  departureAt: string
  returnAt?: string
  isOneWay: boolean
}

export type Price = {
  origin: string
  destination: string
  originAirport: string
  destinationAirport: string
  departureAt: string
  returnAt: string | null
  price: number
  airline: string
  flightNumber: string
  transfers: number
  returnTransfers: number | null
  durationMinutes: number | null
  /** Day another user found this price (YYYY-MM-DD), or null when unknown. */
  foundOn: string | null
  link: string
}

/** One item in the Travelpayouts answer, only the fields we use. */
export type TravelpayoutsItem = {
  origin: string
  destination: string
  origin_airport: string
  destination_airport: string
  departure_at: string
  return_at?: string
  price: number
  airline: string
  flight_number: string | number
  transfers: number
  return_transfers?: number
  duration?: number
  link: string
}

const IATA_CODE = /^[A-Z]{3}$/
const MONTH_OR_DAY = /^\d{4}-\d{2}(-\d{2})?$/

export class InputError extends Error {}

export function parseQuery(params: URLSearchParams): PriceQuery {
  const origin = (params.get('origin') ?? '').toUpperCase()
  const destination = params.get('destination')?.toUpperCase() || undefined
  const departureAt = params.get('departure') ?? ''
  const returnAt = params.get('return') || undefined
  const isOneWay = params.get('oneWay') === 'true'

  if (!IATA_CODE.test(origin))
    throw new InputError('origin must be a 3-letter airport or city code')
  if (destination && !IATA_CODE.test(destination)) {
    throw new InputError('destination must be a 3-letter airport or city code')
  }
  if (!MONTH_OR_DAY.test(departureAt)) {
    throw new InputError('departure must be YYYY-MM or YYYY-MM-DD')
  }
  if (returnAt && !MONTH_OR_DAY.test(returnAt)) {
    throw new InputError('return must be YYYY-MM or YYYY-MM-DD')
  }
  if (isOneWay && returnAt) throw new InputError('a one-way search cannot have a return date')

  return { origin, destination, departureAt, returnAt, isOneWay }
}

/** The token is not part of this URL; it is sent in a header. */
export function buildUpstreamUrl(query: PriceQuery): string {
  const url = new URL(TRAVELPAYOUTS_URL)
  url.searchParams.set('origin', query.origin)
  if (query.destination) url.searchParams.set('destination', query.destination)
  url.searchParams.set('departure_at', query.departureAt)
  if (query.returnAt) url.searchParams.set('return_at', query.returnAt)
  url.searchParams.set('one_way', String(query.isOneWay))
  url.searchParams.set('currency', 'eur')
  url.searchParams.set('sorting', 'price')
  url.searchParams.set('limit', '100')
  return url.toString()
}

/** The relative link holds search_date=DDMMYYYY: the day another user found the price. */
export function findFoundOn(link: string): string | null {
  const match = /[?&]search_date=(\d{2})(\d{2})(\d{4})/.exec(link)
  if (!match) return null
  const [, day, month, year] = match
  return `${year}-${month}-${day}`
}

export function toPrice(item: TravelpayoutsItem): Price {
  return {
    origin: item.origin,
    destination: item.destination,
    originAirport: item.origin_airport,
    destinationAirport: item.destination_airport,
    departureAt: item.departure_at,
    returnAt: item.return_at ?? null,
    price: item.price,
    airline: item.airline,
    flightNumber: String(item.flight_number),
    transfers: item.transfers,
    returnTransfers: item.return_transfers ?? null,
    durationMinutes: item.duration ?? null,
    foundOn: findFoundOn(item.link),
    link: AVIASALES_BASE + item.link,
  }
}
