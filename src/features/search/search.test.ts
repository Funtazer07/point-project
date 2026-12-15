import { expect, test } from 'vitest'
import { allCities, normalise, resolveCity, searchCities, type City } from './search.ts'

const cities: City[] = [
  { name: 'Eindhoven', code: 'EIN', country: 'Netherlands' },
  { name: 'Málaga', code: 'AGP', country: 'Spain' },
  { name: 'Paris', code: 'PAR', country: 'France' },
  { name: 'Paris', code: 'PRX', country: 'United States' },
  { name: 'Riga', code: 'RIX', country: 'Latvia' },
  { name: 'Santa Cruz', code: 'SCZ', country: 'Solomon Islands' },
  { name: 'Vilnius', code: 'VNO', country: 'Lithuania' },
]

test('accents, capitals and extra spaces do not matter', () => {
  expect(normalise('  MÁLAGA ')).toBe('malaga')
})

test('typing the start of a city name finds it', () => {
  expect(searchCities('eind', cities).map((city) => city.code)).toEqual(['EIN'])
})

test('a search ignores accents', () => {
  expect(searchCities('malaga', cities).map((city) => city.code)).toEqual(['AGP'])
})

test('typing an airport code finds the city before other matches', () => {
  const codes = searchCities('rix', cities).map((city) => city.code)

  expect(codes[0]).toBe('RIX')
})

test('the start of a later word in a name also matches', () => {
  expect(searchCities('cruz', cities).map((city) => city.code)).toEqual(['SCZ'])
})

test('names that start with the text come before names that only contain it', () => {
  const list: City[] = [
    { name: 'Marina', code: 'MRN', country: 'Nowhere' },
    { name: 'Rinteln', code: 'RNT', country: 'Germany' },
  ]

  expect(searchCities('rin', list).map((city) => city.code)).toEqual(['RNT', 'MRN'])
})

test('an empty search gives no suggestions', () => {
  expect(searchCities('   ', cities)).toEqual([])
})

test('a search gives at most 8 suggestions', () => {
  expect(searchCities('a', allCities).length).toBeLessThanOrEqual(8)
})

test('a whole city name is found even in capitals', () => {
  expect(resolveCity('EINDHOVEN', cities)).toEqual({ status: 'found', item: cities[0] })
})

test('a name with its country picks the right city out of several', () => {
  expect(resolveCity('Paris, United States', cities)).toEqual({ status: 'found', item: cities[3] })
})

test('a name shared by two cities is ambiguous', () => {
  expect(resolveCity('Paris', cities)).toEqual({ status: 'ambiguous' })
})

test('a text that is no city is unknown', () => {
  expect(resolveCity('Atlantis', cities)).toEqual({ status: 'unknown' })
})

test('the real list has the home cities of this project', () => {
  for (const code of ['EIN', 'AMS', 'BRU', 'RIX']) {
    expect(allCities.some((city) => city.code === code)).toBe(true)
  }
})
