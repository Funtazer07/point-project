import { expect, test } from 'vitest'
import type { Dates } from '../search/dates.ts'
import {
  buildResults,
  describeAge,
  describeDay,
  describeTime,
  describeTransfers,
  isBookingLink,
  formatMinutes,
  isInDates,
  MAX_CITIES,
  rankCities,
  tripCost,
  pricesPerCity,
  sharedNights,
  stayNights,
  type FlightPrice,
} from './results.ts'

const january: Dates = { when: { kind: 'month', month: '2027-01' }, nights: 3 }

function price(overrides: Partial<FlightPrice> = {}): FlightPrice {
  return {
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
    ...overrides,
  }
}

const none = new Set<string>()

test('the stay is counted in nights between the two dates', () => {
  expect(stayNights(price())).toBe(3)
  expect(stayNights(price({ returnAt: null }))).toBeNull()
})

test('a price fits when its month and its length match the choice', () => {
  expect(isInDates(price(), january)).toBe(true)
  expect(isInDates(price({ departureAt: '2027-02-08T10:00:00+01:00' }), january)).toBe(false)
})

test('a stay one night longer or shorter still fits, two nights off does not', () => {
  expect(isInDates(price({ returnAt: '2027-01-12T10:00:00+01:00' }), january)).toBe(true)
  expect(isInDates(price({ returnAt: '2027-01-10T10:00:00+01:00' }), january)).toBe(true)
  expect(isInDates(price({ returnAt: '2027-01-13T10:00:00+01:00' }), january)).toBe(false)
})

test('a one-way price never fits a round trip', () => {
  expect(isInDates(price({ returnAt: null }), january)).toBe(false)
})

test('a price outside the chosen date range does not fit', () => {
  const range: Dates = {
    when: { kind: 'range', from: '2027-01-09', until: '2027-01-20' },
    nights: 3,
  }

  expect(isInDates(price(), range)).toBe(false)
  expect(
    isInDates(
      price({ departureAt: '2027-01-10T08:00:00+01:00', returnAt: '2027-01-13T08:00:00+01:00' }),
      range,
    ),
  ).toBe(true)
  expect(
    isInDates(
      price({ departureAt: '2027-01-18T08:00:00+01:00', returnAt: '2027-01-21T08:00:00+01:00' }),
      range,
    ),
  ).toBe(false)
})

test('prices are grouped per city, cheapest first, and home cities are left out', () => {
  const byCity = pricesPerCity(
    [price({ price: 120 }), price({ price: 90 }), price({ destination: 'EIN', price: 10 })],
    january,
    new Set(['EIN']),
  )

  expect([...byCity.keys()]).toEqual(['PRG'])
  expect(byCity.get('PRG')?.map((item) => item.price)).toEqual([90, 120])
})

test('a city both people can reach shows both prices, the total and the time gap', () => {
  const [city] = buildResults(
    [price({ price: 80, durationMinutes: 100 })],
    [price({ price: 60, durationMinutes: 160 })],
    january,
    none,
  )

  expect(city).toMatchObject({ code: 'PRG', name: 'Prague', total: 140, gapMinutes: 60 })
})

test('a city with a price for only one person stays in the list', () => {
  const cities = buildResults([price()], [], january, none)

  expect(cities).toHaveLength(1)
  expect(cities[0]).toMatchObject({
    first: expect.anything(),
    second: null,
    total: null,
    gapMinutes: null,
    score: null,
  })
})

test('a missing flight time leaves the gap and the score empty but keeps the total', () => {
  const [city] = buildResults([price()], [price({ durationMinutes: null })], january, none)

  expect(city.total).toBe(200)
  expect(city.gapMinutes).toBeNull()
  expect(city.score).toBeNull()
})

test('a trip with a long journey ranks below a shorter one even when the travel times match', () => {
  const cities = buildResults(
    [
      price({ destination: 'PAR', price: 103, durationMinutes: 1195 }),
      price({ destination: 'BCN', price: 109, durationMinutes: 289 }),
    ],
    [
      price({ destination: 'PAR', price: 174, durationMinutes: 1210 }),
      price({ destination: 'BCN', price: 83, durationMinutes: 430 }),
    ],
    january,
    none,
  )

  expect(cities.map((city) => city.code)).toEqual(['BCN', 'PAR'])
})

test('a person cost is the fare plus ten euros for every hour of travel', () => {
  expect(tripCost(price({ price: 100, durationMinutes: 120 }))).toBe(120)
  expect(tripCost(price({ durationMinutes: null }))).toBeNull()
})

test('the score adds both costs and half of the difference between them', () => {
  const [city] = buildResults(
    [price({ price: 100, durationMinutes: 60 })],
    [price({ price: 200, durationMinutes: 120 })],
    january,
    none,
  )

  // costs 110 and 220: 330 + 0.5 * 110
  expect(city.score).toBe(385)
})

test('a big difference between the two people lowers the rank of a city', () => {
  const cities = buildResults(
    [
      price({ destination: 'PRG', price: 100, durationMinutes: 60 }),
      price({ destination: 'WAW', price: 100, durationMinutes: 60 }),
    ],
    [
      price({ destination: 'PRG', price: 100, durationMinutes: 60 }),
      price({ destination: 'WAW', price: 100, durationMinutes: 600 }),
    ],
    january,
    none,
  )

  expect(cities.map((city) => city.code)).toEqual(['PRG', 'WAW'])
})

test('a missing flight time leaves the score empty and the city is ordered by total price', () => {
  const cities = buildResults(
    [
      price({ destination: 'PRG', price: 300, durationMinutes: null }),
      price({ destination: 'WAW', price: 100, durationMinutes: null }),
    ],
    [
      price({ destination: 'PRG', price: 300, durationMinutes: null }),
      price({ destination: 'WAW', price: 100, durationMinutes: null }),
    ],
    january,
    none,
  )

  expect(cities.map((city) => city.code)).toEqual(['WAW', 'PRG'])
  expect(cities[0].score).toBeNull()
})

test('cities with both prices come before cities with one price', () => {
  const ranked = rankCities(
    buildResults(
      [price({ destination: 'PRG', price: 10 }), price({ destination: 'WAW', price: 300 })],
      [price({ destination: 'WAW', price: 300 })],
      january,
      none,
    ),
  )

  expect(ranked.map((city) => city.code)).toEqual(['WAW', 'PRG'])
})

test('no more than 15 cities are listed', () => {
  const many = Array.from({ length: 20 }, (_, index) =>
    price({ destination: `A${String(index).padStart(2, '0')}`, price: 100 + index }),
  )

  expect(buildResults(many, [], january, none)).toHaveLength(MAX_CITIES)
})

test('flight time is written in hours and minutes', () => {
  expect(formatMinutes(45)).toBe('45 min')
  expect(formatMinutes(120)).toBe('2 h')
  expect(formatMinutes(135)).toBe('2 h 15 min')
})

test('the age of a price is written in days and never called live', () => {
  const today = new Date(2026, 11, 15)

  expect(describeAge('2026-12-12', today)).toBe('checked 3 days ago')
  expect(describeAge('2026-12-14', today)).toBe('checked 1 day ago')
  expect(describeAge('2026-12-15', today)).toBe('checked today')
  expect(describeAge(null, today)).toBe('checked a while ago')
})

test('a day is written with its weekday and no time zone shift', () => {
  expect(describeDay('2027-01-08T23:55:00+01:00')).toBe('Fri 8 Jan')
  expect(describeDay('2027-01-11T00:10:00+01:00')).toBe('Mon 11 Jan')
})

const later = {
  departureAt: '2027-01-22T10:00:00+01:00',
  returnAt: '2027-01-25T10:00:00+01:00',
}

test('shared nights are the nights both trips have in common', () => {
  expect(sharedNights(price(), price())).toBe(3)
  expect(sharedNights(price(), price({ departureAt: '2027-01-10T08:00:00+01:00' }))).toBe(1)
  expect(sharedNights(price(), price(later))).toBe(0)
})

test('a pair that meets is chosen even when each person has a cheaper trip on other dates', () => {
  const [city] = buildResults(
    [price({ price: 50 }), price({ price: 80, ...later })],
    [price({ price: 60, ...later })],
    january,
    none,
  )

  expect(city).toMatchObject({ total: 140, togetherNights: 3 })
  expect(city.first?.departureAt).toBe(later.departureAt)
})

test('a city where the trips never overlap stays in the list without a total', () => {
  const [city] = buildResults([price()], [price(later)], january, none)

  expect(city).toMatchObject({ total: null, gapMinutes: null, togetherNights: null })
  expect(city.first).not.toBeNull()
  expect(city.second).not.toBeNull()
})

test('trips that overlap for less than the chosen length do not count as meeting', () => {
  const [city] = buildResults(
    [price()],
    [price({ departureAt: '2027-01-10T08:00:00+01:00', returnAt: '2027-01-13T08:00:00+01:00' })],
    january,
    none,
  )

  expect(city.togetherNights).toBeNull()
})

test('cities where you meet come before cities where the trips do not overlap', () => {
  const cities = buildResults(
    [price({ destination: 'PRG', price: 10 }), price({ destination: 'WAW', price: 300 })],
    [price({ destination: 'PRG', ...later }), price({ destination: 'WAW', price: 300 })],
    january,
    none,
  )

  expect(cities.map((city) => city.code)).toEqual(['WAW', 'PRG'])
})

test('the transfers are described for both directions', () => {
  expect(describeTransfers(price({ transfers: 0, returnTransfers: 0 }))).toBe('direct both ways')
  expect(describeTransfers(price({ transfers: 1, returnTransfers: 0 }))).toBe(
    '1 transfer there, direct back',
  )
  expect(describeTransfers(price({ transfers: 2, returnTransfers: 1 }))).toBe(
    '2 transfers there, 1 transfer back',
  )
  expect(describeTransfers(price({ transfers: 1, returnTransfers: null }))).toBe('1 transfer there')
})

test('the time of a flight is the time on the clock where it leaves', () => {
  expect(describeTime('2027-01-08T19:55:00+01:00')).toBe('19:55')
  expect(describeTime('2027-01-14T06:15:00Z')).toBe('06:15')
})

test('only a secure Aviasales address counts as a booking link', () => {
  expect(isBookingLink('https://www.aviasales.com/search/EIN0801PRG11011?t=x')).toBe(true)
  expect(isBookingLink('http://www.aviasales.com/search/x')).toBe(false)
  expect(isBookingLink('https://aviasales.com.evil.example/search/x')).toBe(false)
  expect(isBookingLink('javascript:alert(1)')).toBe(false)
  expect(isBookingLink('/search/x')).toBe(false)
})
