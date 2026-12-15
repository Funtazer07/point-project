import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('the page shows the Point heading', () => {
  render(<App />)

  expect(screen.getByRole('heading', { level: 1, name: 'Point' })).toBeInTheDocument()
})

test('the page asks for two home cities', () => {
  render(<App />)

  expect(screen.getByRole('combobox', { name: 'Your home city' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'The other person’s home city' })).toBeInTheDocument()
})

test('after two cities are chosen the page shows where the trip starts', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.click(screen.getByRole('button', { name: 'Continue' }))

  expect(screen.getByText('Starting from Eindhoven (EIN) and Riga (RIX).')).toBeInTheDocument()
})

test('the focus follows the keyboard user after Continue and after Change cities', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.keyboard('{Enter}')
  expect(screen.getByText('Starting from Eindhoven (EIN) and Riga (RIX).')).toHaveFocus()

  await user.tab()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('combobox', { name: 'Your home city' })).toHaveFocus()
})

test('the page has a main area for screen readers', () => {
  render(<App />)

  expect(screen.getByRole('main')).toBeInTheDocument()
})
