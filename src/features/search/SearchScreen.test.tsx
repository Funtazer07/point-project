import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import SearchScreen from './SearchScreen.tsx'

const yourCity = () => screen.getByRole('combobox', { name: 'Your home city' })
const otherCity = () => screen.getByRole('combobox', { name: 'The other person’s home city' })

test('both fields have a visible label', () => {
  render(<SearchScreen onSearch={() => {}} />)

  expect(screen.getByText('Your home city')).toBeVisible()
  expect(screen.getByText('The other person’s home city')).toBeVisible()
})

test('typing shows suggestions that include the airport code', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await user.type(yourCity(), 'Eind')

  expect(screen.getByRole('option', { name: 'Eindhoven, Netherlands (EIN)' })).toBeVisible()
})

test('two cities can be chosen with the keyboard only', async () => {
  const user = userEvent.setup()
  const onSearch = vi.fn()
  render(<SearchScreen onSearch={onSearch} />)

  await user.tab()
  await user.keyboard('Eind{ArrowDown}{Enter}')
  await user.tab()
  expect(screen.getByText(/Airports for Eindhoven/)).toHaveFocus()
  // jsdom also tabs into the closed airport list, a browser skips it, so the next step is set by hand.
  act(() => otherCity().focus())
  await user.keyboard('Riga{Enter}')

  expect(onSearch).toHaveBeenCalledTimes(1)
  const trip = onSearch.mock.calls[0][0]
  expect(trip.from.city.code).toBe('EIN')
  expect(trip.from.airports.map((airport: { code: string }) => airport.code)).toEqual(['EIN'])
  expect(trip.to.city.code).toBe('RIX')
  expect(trip.to.airports.map((airport: { code: string }) => airport.code)).toEqual(['RIX'])
})

test('Escape closes the suggestions and keeps the text', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await user.type(yourCity(), 'Eind')
  await user.keyboard('{Escape}')

  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  expect(yourCity()).toHaveValue('Eind')
})

test('a city that does not exist gives a clear error when you leave the field', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await user.type(yourCity(), 'Atlantis')
  await user.tab()

  expect(screen.getByRole('alert')).toHaveTextContent('We could not find “Atlantis”')
  expect(yourCity()).toBeInvalid()
})

test('an error goes away when the city is fixed', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await user.type(yourCity(), 'Atlantis')
  await user.tab()
  await user.clear(yourCity())
  await user.type(yourCity(), 'Riga')
  await user.tab()

  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('after a failed Continue the focus moves to the first field with a problem', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await user.click(screen.getByRole('button', { name: 'Continue' }))
  expect(yourCity()).toHaveFocus()

  await user.type(yourCity(), 'Eindhoven')
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  expect(otherCity()).toHaveFocus()
})

test('empty fields give an error for each field and nothing is searched', async () => {
  const user = userEvent.setup()
  const onSearch = vi.fn()
  render(<SearchScreen onSearch={onSearch} />)

  await user.click(screen.getByRole('button', { name: 'Continue' }))

  expect(screen.getAllByRole('alert')).toHaveLength(2)
  expect(onSearch).not.toHaveBeenCalled()
})

test('Tab after typing a full city name reaches the airports of that city', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()

  expect(screen.getByText(/Airports for Eindhoven/).closest('summary')).toHaveFocus()
})
