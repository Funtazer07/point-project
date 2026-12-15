import { expect, test } from 'vitest'
import { buildUpstreamUrl, findFoundOn, InputError, parseQuery, toPrice } from './prices.ts'
import { sampleItem } from './testData.ts'

test('a one-way search to anywhere needs only an origin and a month', () => {
  const query = parseQuery(new URLSearchParams('origin=ein&departure=2027-01&oneWay=true'))

  expect(query).toEqual({
    origin: 'EIN',
    destination: undefined,
    departureAt: '2027-01',
    returnAt: undefined,
    isOneWay: true,
  })
})

test('a round trip keeps the destination and the return date', () => {
  const query = parseQuery(
    new URLSearchParams('origin=RIX&destination=PRG&departure=2027-01-10&return=2027-01-15'),
  )

  expect(query.destination).toBe('PRG')
  expect(query.returnAt).toBe('2027-01-15')
  expect(query.isOneWay).toBe(false)
})

test.each([
  ['origin=EINDHOVEN&departure=2027-01', 'origin'],
  ['origin=EIN&destination=12&departure=2027-01', 'destination'],
  ['origin=EIN&departure=january', 'departure'],
  ['origin=EIN&departure=2027-01&return=soon', 'return'],
  ['origin=EIN&departure=2027-01&return=2027-02&oneWay=true', 'one-way'],
])('the search "%s" is refused with a message about %s', (input, word) => {
  expect(() => parseQuery(new URLSearchParams(input))).toThrow(InputError)
  expect(() => parseQuery(new URLSearchParams(input))).toThrow(word)
})

test('the Travelpayouts URL never contains the token', () => {
  const url = new URL(buildUpstreamUrl({ origin: 'EIN', departureAt: '2027-01', isOneWay: true }))

  expect(url.origin + url.pathname).toBe(
    'https://api.travelpayouts.com/aviasales/v3/prices_for_dates',
  )
  expect(url.searchParams.get('origin')).toBe('EIN')
  expect(url.searchParams.has('destination')).toBe(false)
  expect(url.searchParams.get('one_way')).toBe('true')
  expect(url.searchParams.get('currency')).toBe('eur')
  expect(url.searchParams.has('token')).toBe(false)
})

test('the day a price was found is read from the link', () => {
  expect(findFoundOn('/search/X?t=1&search_date=09122026')).toBe('2026-12-09')
})

test('a link without a search date gives no found day', () => {
  expect(findFoundOn('/search/X?t=1')).toBeNull()
})

test('an API item becomes a price with an absolute booking link', () => {
  const price = toPrice(sampleItem)

  expect(price.destinationAirport).toBe('WMI')
  expect(price.price).toBe(16)
  expect(price.flightNumber).toBe('4021')
  expect(price.returnAt).toBeNull()
  expect(price.foundOn).toBe('2026-12-09')
  expect(price.link).toBe('https://www.aviasales.com' + sampleItem.link)
})
