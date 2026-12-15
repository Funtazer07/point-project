import { afterEach, expect, test, vi } from 'vitest'
import type { Trip } from '../search/search.ts'
import { fetchPrices, loadCities, searchMonths } from './prices.ts'
import type { FlightPrice } from './results.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

const sample: FlightPrice = {
  destination: 'PRG',
  originAirport: 'EIN',
  destinationAirport: 'PRG',
  departureAt: '2027-01-08T19:55:00+01:00',
  returnAt: '2027-01-11T10:00:00+01:00',
  price: 100,
  transfers: 0,
  durationMinutes: 120,
  foundOn: '2026-12-12',
  link: '/search/x',
}

function stubFetch(prices: FlightPrice[], status = 200) {
  const fetchMock = vi.fn(async (_url: string) =>
    Response.json({ currency: 'eur', prices }, { status }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const airport = (code: string, cityCode = code) => ({ name: code, code, cityCode, lat: 0, lon: 0 })

const trip: Trip = {
  from: {
    city: { name: 'Eindhoven', code: 'EIN', country: 'Netherlands' },
    airports: [airport('EIN'), airport('AMS')],
  },
  to: { city: { name: 'Riga', code: 'RIX', country: 'Latvia' }, airports: [airport('RIX')] },
  dates: { when: { kind: 'month', month: '2027-01' }, nights: 3 },
}

test('a month search asks for that month only', () => {
  expect(searchMonths(trip.dates)).toEqual(['2027-01'])
})

test('a date range asks for every month it touches, up to three', () => {
  const range = (from: string, until: string) => ({
    when: { kind: 'range' as const, from, until },
    nights: 2,
  })

  expect(searchMonths(range('2027-01-20', '2027-02-05'))).toEqual(['2027-01', '2027-02'])
  expect(searchMonths(range('2026-12-20', '2027-01-05'))).toEqual(['2026-12', '2027-01'])
  expect(searchMonths(range('2027-01-01', '2027-09-01'))).toHaveLength(3)
})

test('the browser asks our own price function and never Travelpayouts', async () => {
  const fetchMock = stubFetch([sample])

  await fetchPrices('EIN', '2027-01')

  const url = String(fetchMock.mock.calls[0][0])
  expect(url).toBe('/api/prices?origin=EIN&departure=2027-01&return=2027-01')
})

test('a price function error is thrown', async () => {
  stubFetch([], 502)

  await expect(fetchPrices('EIN', '2027-01')).rejects.toThrow('502')
})

test('every ticked airport is searched once per month', async () => {
  const fetchMock = stubFetch([sample])

  await loadCities(trip)

  const origins = fetchMock.mock.calls.map((call) =>
    new URL(String(call[0]), 'http://x').searchParams.get('origin'),
  )
  expect(origins.sort()).toEqual(['AMS', 'EIN', 'RIX'])
})

test('a city is not offered as a destination when it is where someone already lives', async () => {
  stubFetch([sample, { ...sample, destination: 'AMS' }, { ...sample, destination: 'RIX' }])

  const cities = await loadCities(trip)

  expect(cities.map((city) => city.code)).toEqual(['PRG'])
})
