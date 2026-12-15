import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import App from './App.tsx'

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

test('the page has a main area for screen readers', () => {
  render(<App />)

  expect(screen.getByRole('main')).toBeInTheDocument()
})
