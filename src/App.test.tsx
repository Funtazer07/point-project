import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ currency: 'eur', prices: [] })),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const summary = 'Starting from Eindhoven and Riga. Flying from these airports:'

test('the page shows the Point heading', () => {
  render(<App />)

  expect(screen.getByRole('heading', { level: 1, name: 'Point' })).toBeInTheDocument()
})

test('the page asks for two home cities', () => {
  render(<App />)

  expect(screen.getByRole('combobox', { name: 'Your home city' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'The other person’s home city' })).toBeInTheDocument()
})

test('after two cities are chosen the page shows where each person flies from', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.click(screen.getByRole('button', { name: 'Continue' }))

  expect(screen.getByText(summary)).toBeInTheDocument()
  expect(screen.getByText('Eindhoven: EIN')).toBeInTheDocument()
  expect(screen.getByText('Riga: RIX')).toBeInTheDocument()
  expect(screen.getByText(/^When: Any time in .*, 2 nights\.$/)).toBeInTheDocument()
})

test('the focus follows the keyboard user after Continue and after Change the search', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.keyboard('{Enter}')
  expect(screen.getByText(summary)).toHaveFocus()

  await user.tab()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('combobox', { name: 'Your home city' })).toHaveFocus()
})

test('Change the search brings back the cities, airports and dates from the last search', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.click(screen.getByText(/Airports for Eindhoven/))
  await user.click(screen.getByRole('checkbox', { name: /Amsterdam Airport Schiphol/ }))
  await user.type(
    screen.getByRole('combobox', { name: 'Add another airport for Eindhoven' }),
    'Riga Inter',
  )
  await user.click(screen.getByRole('option', { name: 'Riga International Airport (RIX)' }))
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.selectOptions(screen.getByRole('combobox', { name: 'How long is the trip?' }), '4')
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await user.click(screen.getByRole('button', { name: 'Change the search' }))

  expect(screen.getByRole('combobox', { name: 'Your home city' })).toHaveValue(
    'Eindhoven, Netherlands',
  )
  expect(screen.getByRole('combobox', { name: 'The other person’s home city' })).toHaveValue(
    'Riga, Latvia',
  )
  expect(screen.getByText('Airports for Eindhoven: EIN, RIX, AMS (change)')).toBeInTheDocument()
  expect(
    screen.getByRole('checkbox', { name: /Riga International Airport \(RIX\), added/ }),
  ).toBeChecked()
  expect(screen.getByRole('checkbox', { name: /Amsterdam Airport Schiphol/ })).toBeChecked()
  expect(screen.getByRole('combobox', { name: 'How long is the trip?' })).toHaveValue('4')
})

test('after Change the search the airports can be changed without choosing the city again', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await user.click(screen.getByRole('button', { name: 'Change the search' }))
  await user.click(screen.getByRole('checkbox', { name: /Brussels Airport/ }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))

  expect(screen.getByText('Eindhoven: EIN, BRU')).toBeInTheDocument()
})

test('the page has a main area for screen readers', () => {
  render(<App />)

  expect(screen.getByRole('main')).toBeInTheDocument()
})

test('a link with ?demo shows the demo banner and the way back to live prices', async () => {
  window.history.pushState({}, '', '/?demo')
  const user = userEvent.setup()
  render(<App />)

  expect(await screen.findByText(/Demo mode\./)).toBeInTheDocument()
  expect(
    await screen.findByText(/saved prices from \d{1,2} \w{3} \d{4}, not live prices/),
  ).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Use live prices' }))
  expect(screen.queryByText(/Demo mode\./)).not.toBeInTheDocument()
  window.history.pushState({}, '', '/')
})

test('without ?demo there is no demo banner', () => {
  render(<App />)

  expect(screen.queryByText(/Demo mode\./)).not.toBeInTheDocument()
})
