import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import TripScreen from './TripScreen.tsx'
import type { CityResult, FlightPrice } from './results.ts'

const link = 'https://www.aviasales.com/search/EIN0801PRG11011?t=abc'

const leg: FlightPrice = {
  destination: 'PRG',
  originAirport: 'EIN',
  destinationAirport: 'PRG',
  departureAt: '2027-01-08T19:55:00+01:00',
  returnAt: '2027-01-11T10:00:00+01:00',
  price: 80,
  transfers: 0,
  returnTransfers: 1,
  durationMinutes: 400,
  foundOn: '2026-12-12',
  link,
}

const city: CityResult = {
  code: 'PRG',
  name: 'Prague',
  country: 'Czech Republic',
  first: leg,
  second: { ...leg, originAirport: 'RIX', price: 60, link: link.replace('EIN', 'RIX') },
  total: 140,
  gapMinutes: 0,
  score: 600,
  togetherNights: 3,
}

const today = new Date(2026, 11, 15)
const names: [string, string] = ['Eindhoven', 'Riga']

function show(result: CityResult = city, onBack = vi.fn()) {
  render(<TripScreen city={result} names={names} today={today} onBack={onBack} />)
  return onBack
}

test('each person gets the outbound and the return flight with day, time and airports', () => {
  show()

  const person = screen
    .getByRole('heading', { name: 'Eindhoven' })
    .closest('section') as HTMLElement
  expect(
    within(person).getByText(/Outbound: Fri 8 Jan, 19:55, .*\(EIN\) to .*\(PRG\), direct\./),
  ).toBeInTheDocument()
  expect(
    within(person).getByText(/Return: Mon 11 Jan, 10:00, .*\(PRG\) to .*\(EIN\), 1 transfer\./),
  ).toBeInTheDocument()
  expect(
    within(person).getByText(/About €80 for the round trip, checked 3 days ago/),
  ).toBeInTheDocument()
})

test('each person has a booking link to Aviasales that opens in a new tab', () => {
  show()

  const links = screen.getAllByRole('link', {
    name: /Check the real price and book .* on Aviasales/,
  })
  expect(links).toHaveLength(2)
  expect(links[0]).toHaveAttribute('href', link)
  expect(links[0]).toHaveAttribute('target', '_blank')
  expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer')
})

test('the screen says the real price is shown on the booking site', () => {
  show()

  expect(screen.getByText(/real price is shown on the booking site/)).toBeInTheDocument()
})

test('a person with no recent price has no booking link and the city stays', () => {
  show({ ...city, second: null, total: null, gapMinutes: null, togetherNights: null })

  expect(screen.getByText(/No recent price for this city/)).toBeInTheDocument()
  expect(screen.getAllByRole('link')).toHaveLength(1)
})

test('a booking link that is not from Aviasales is not shown', () => {
  show({ ...city, first: { ...leg, link: 'https://example.com/x' } })

  expect(screen.getByText(/could not build a booking link/)).toBeInTheDocument()
  expect(screen.getAllByRole('link')).toHaveLength(1)
})

test('the heading gets the focus and Back to the cities goes back', async () => {
  const onBack = show()

  expect(
    screen.getByRole('heading', { name: 'Your trips to Prague, Czech Republic' }),
  ).toHaveFocus()
  await userEvent.click(screen.getByRole('button', { name: 'Back to the cities' }))
  expect(onBack).toHaveBeenCalledTimes(1)
})
