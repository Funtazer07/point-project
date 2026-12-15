import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { Trip } from '../search/search.ts'
import ResultsScreen from './ResultsScreen.tsx'
import type { FlightPrice } from './results.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

const base: FlightPrice = {
  destination: 'PRG',
  originAirport: 'EIN',
  destinationAirport: 'PRG',
  departureAt: '2027-01-08T19:55:00+01:00',
  returnAt: '2027-01-11T10:00:00+01:00',
  price: 100,
  transfers: 0,
  durationMinutes: 120,
  returnTransfers: 0,
  foundOn: '2026-12-12',
  link: 'https://www.aviasales.com/search/x',
}

const airport = (code: string) => ({ name: code, code, cityCode: code, lat: 0, lon: 0 })

const trip: Trip = {
  from: {
    city: { name: 'Eindhoven', code: 'EIN', country: 'Netherlands' },
    airports: [airport('EIN')],
  },
  to: { city: { name: 'Riga', code: 'RIX', country: 'Latvia' }, airports: [airport('RIX')] },
  dates: { when: { kind: 'month', month: '2027-01' }, nights: 3 },
}

const today = new Date(2026, 11, 15)

function stubPrices(byOrigin: Record<string, FlightPrice[]>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const origin = new URL(url, 'http://x').searchParams.get('origin') ?? ''
      return Response.json({ currency: 'eur', prices: byOrigin[origin] ?? [] })
    }),
  )
}

test('it says it is looking for prices while it waits', () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
  render(<ResultsScreen trip={trip} today={today} />)

  expect(screen.getByRole('status')).toHaveTextContent('Looking for prices')
})

test('a city shows both prices, their age, both airports, both times and the total', async () => {
  stubPrices({
    EIN: [{ ...base, price: 80, durationMinutes: 100 }],
    RIX: [{ ...base, originAirport: 'RIX', price: 60, durationMinutes: 160 }],
  })
  render(<ResultsScreen trip={trip} today={today} />)

  const city = await screen.findByRole('heading', { name: 'Prague, Czech Republic' })
  const card = city.closest('li') as HTMLElement
  expect(
    within(card).getByText(
      /Eindhoven: about €80 for the round trip, checked 3 days ago\. Round trip Fri 8 Jan to Mon 11 Jan \(3 nights\)\. Eindhoven Airport \(EIN\) to .+ \(PRG\) and back/,
    ),
  ).toBeInTheDocument()
  expect(
    within(card).getByText(
      /Riga: about €60 for the round trip, checked 3 days ago\. Round trip Fri 8 Jan to Mon 11 Jan \(3 nights\)\. Riga International Airport \(RIX\) to .+ \(PRG\) and back/,
    ),
  ).toBeInTheDocument()
  expect(within(card).getByText('About €140 together.')).toBeInTheDocument()
  expect(within(card).getAllByText(/\(direct both ways\)/)).toHaveLength(2)
  expect(within(card).getByText('You are together for 3 nights.')).toBeInTheDocument()
  expect(within(card).getByText('One of you travels 1 h longer.')).toBeInTheDocument()
})

test('a city without a recent price for one person stays and says so', async () => {
  stubPrices({ EIN: [base] })
  render(<ResultsScreen trip={trip} today={today} />)

  expect(await screen.findByText('Riga: no recent price')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: /Prague/ })).toBeInTheDocument()
})

test('the screen reminds that prices are not live', async () => {
  stubPrices({ EIN: [base] })
  render(<ResultsScreen trip={trip} today={today} />)

  expect(await screen.findByText(/not live prices/)).toBeInTheDocument()
  expect(screen.queryByText(/\blive price\b(?!s)/i)).not.toBeInTheDocument()
})

test('when nothing is found it says so in a sentence', async () => {
  stubPrices({})
  render(<ResultsScreen trip={trip} today={today} />)

  expect(await screen.findByText(/found no recent prices for these dates/)).toBeInTheDocument()
})

test('when the price function fails the user gets a short sentence', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('', { status: 502 })),
  )
  render(<ResultsScreen trip={trip} today={today} />)

  expect(await screen.findByRole('alert')).toHaveTextContent('We could not load prices right now.')
})

test('a city where the two trips do not overlap says you would not meet', async () => {
  stubPrices({
    EIN: [base],
    RIX: [
      {
        ...base,
        originAirport: 'RIX',
        departureAt: '2027-01-22T10:00:00+01:00',
        returnAt: '2027-01-25T10:00:00+01:00',
      },
    ],
  })
  render(<ResultsScreen trip={trip} today={today} />)

  expect(await screen.findByText(/do not overlap, so you would not meet/)).toBeInTheDocument()
  expect(screen.queryByText(/together\./)).not.toBeInTheDocument()
})

test('opening a city shows its trips and Back to the cities returns to the list', async () => {
  const user = userEvent.setup()
  stubPrices({ EIN: [base], RIX: [{ ...base, originAirport: 'RIX' }] })
  render(<ResultsScreen trip={trip} today={today} />)

  await user.click(await screen.findByRole('button', { name: /booking links for Prague/ }))
  expect(screen.getByRole('heading', { name: /Your trips to Prague/ })).toBeInTheDocument()
  expect(
    screen.queryByRole('heading', { name: 'Cities where you can meet' }),
  ).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Back to the cities' }))
  expect(
    await screen.findByRole('heading', { name: 'Cities where you can meet' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Prague, Czech Republic' })).toBeInTheDocument()
})

test('when the prices fail the screen offers the saved demo prices', async () => {
  const user = userEvent.setup()
  const onUseDemo = vi.fn()
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('', { status: 500 })),
  )
  render(<ResultsScreen trip={trip} today={today} onUseDemo={onUseDemo} />)

  await user.click(await screen.findByRole('button', { name: 'Use the saved demo prices' }))
  expect(onUseDemo).toHaveBeenCalledTimes(1)
})

test('in demo mode the saved prices are shown without calling the price function', async () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  const fromEindhoven: Trip = {
    ...trip,
    to: { ...trip.to, airports: [airport('EIN')] },
  }
  render(<ResultsScreen trip={fromEindhoven} today={today} isDemo />)

  expect(await screen.findAllByRole('heading', { level: 3 })).not.toHaveLength(0)
  expect(fetchMock).not.toHaveBeenCalled()
})

test('in demo mode a month that was not saved says the demo has no prices for it', async () => {
  // A month far ahead, so recording more prices into the saved file cannot change this test.
  const unsaved: Trip = { ...trip, dates: { when: { kind: 'month', month: '2031-01' }, nights: 3 } }
  render(<ResultsScreen trip={unsaved} today={today} isDemo />)

  expect(await screen.findByText(/demo has no saved prices/)).toBeInTheDocument()
})
