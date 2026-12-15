import { afterEach, expect, test, vi } from 'vitest'
import { demoPrices, demoRecordedOn, isDemoRequested } from './demo.ts'
import { fetchPrices, loadCities } from './prices.ts'
import type { Trip } from '../search/search.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

const airport = (code: string, cityCode: string) => ({
  name: code,
  code,
  cityCode,
  lat: 0,
  lon: 0,
})

const trip: Trip = {
  from: {
    city: { name: 'Eindhoven', code: 'EIN', country: 'Netherlands' },
    airports: [airport('EIN', 'EIN')],
  },
  to: {
    city: { name: 'Eindhoven', code: 'EIN', country: 'Netherlands' },
    airports: [airport('EIN', 'EIN')],
  },
  dates: { when: { kind: 'month', month: '2027-01' }, nights: 3 },
}

test('demo mode starts from a link with ?demo and not from other links', () => {
  expect(isDemoRequested('?demo')).toBe(true)
  expect(isDemoRequested('?demo=1')).toBe(true)
  expect(isDemoRequested('?other=1')).toBe(false)
  expect(isDemoRequested('')).toBe(false)
})

test('the saved file holds real round trips from Eindhoven for January 2027', async () => {
  const prices = await demoPrices('EIN', '2027-01')

  expect(prices.length).toBeGreaterThan(20)
  expect(
    prices.every((price) => price.returnAt !== null && price.link.startsWith('https://')),
  ).toBe(true)
  expect(await demoRecordedOn()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
})

test('an airport or month that was not saved gives no prices instead of an error', async () => {
  expect(await demoPrices('RIX', '2031-01')).toEqual([])
})

test('demo mode never calls the price function', async () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)

  await fetchPrices('EIN', '2027-01', undefined, true)
  await loadCities(trip, undefined, true)

  expect(fetchMock).not.toHaveBeenCalled()
})
