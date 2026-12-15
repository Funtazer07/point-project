import { expect, test } from 'vitest'
import {
  airportsOfCity,
  allAirports,
  distanceKm,
  nearbyAirports,
  resolveAirport,
  searchAirports,
} from './airports.ts'
import type { Airport, City } from './search.ts'

const ein: Airport = {
  name: 'Eindhoven Airport',
  code: 'EIN',
  cityCode: 'EIN',
  lat: 51.46,
  lon: 5.39,
}
const ams: Airport = {
  name: 'Amsterdam Airport Schiphol',
  code: 'AMS',
  cityCode: 'AMS',
  lat: 52.31,
  lon: 4.76,
}
const bru: Airport = {
  name: 'Brussels Airport',
  code: 'BRU',
  cityCode: 'BRU',
  lat: 50.9,
  lon: 4.48,
}
const rix: Airport = {
  name: 'Riga International Airport',
  code: 'RIX',
  cityCode: 'RIX',
  lat: 56.92,
  lon: 23.98,
}
const lhr: Airport = {
  name: 'London Heathrow Airport',
  code: 'LHR',
  cityCode: 'LON',
  lat: 51.47,
  lon: -0.45,
}
const lgw: Airport = {
  name: 'London Gatwick Airport',
  code: 'LGW',
  cityCode: 'LON',
  lat: 51.15,
  lon: -0.18,
}
const airports = [ams, bru, ein, lgw, lhr, rix]

test('the distance between Eindhoven and Amsterdam airports is about 104 km', () => {
  expect(distanceKm(ein, ams)).toBeGreaterThan(100)
  expect(distanceKm(ein, ams)).toBeLessThan(108)
})

test('a city gets all of its own airports', () => {
  const london: City = { name: 'London', code: 'LON', country: 'United Kingdom' }

  expect(airportsOfCity(london, airports).map((airport) => airport.code)).toEqual(['LGW', 'LHR'])
})

test('airports near Eindhoven are suggested, nearest first, without Eindhoven itself', () => {
  const suggested = nearbyAirports([ein], airports)

  expect(suggested.map((item) => item.airport.code)).toEqual(['BRU', 'AMS'])
  expect(suggested[0].distanceKm).toBeLessThan(suggested[1].distanceKm)
})

test('airports far away are not suggested', () => {
  expect(nearbyAirports([ein], airports).some((item) => item.airport.code === 'RIX')).toBe(false)
})

test('the home airports are never suggested, even when they are near each other', () => {
  const codes = nearbyAirports([lhr, lgw], [lhr, lgw, ein]).map((item) => item.airport.code)

  expect(codes).toEqual([])
})

test('an airport is found by the start of its name or by its code', () => {
  expect(searchAirports('schiph', airports).map((airport) => airport.code)).toEqual(['AMS'])
  expect(searchAirports('bru', airports)[0].code).toBe('BRU')
})

test('a whole airport name is found', () => {
  expect(resolveAirport('Brussels Airport', airports)).toEqual({ status: 'found', item: bru })
})

test('a text that is no airport is unknown', () => {
  expect(resolveAirport('Atlantis', airports)).toEqual({ status: 'unknown' })
})

test('in the real data Eindhoven suggests Amsterdam and Brussels, and no railway station', () => {
  const real = allAirports
  const home = real.filter((airport) => airport.cityCode === 'EIN')
  const codes = nearbyAirports(home, real).map((item) => item.airport.code)

  expect(home.map((airport) => airport.code)).toEqual(['EIN'])
  expect(codes).toContain('AMS')
  expect(codes).toContain('BRU')
  expect(real.some((airport) => airport.code === 'ZYE')).toBe(false)
})
