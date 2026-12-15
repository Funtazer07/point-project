import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import SearchScreen from './SearchScreen.tsx'

const today = new Date(2026, 11, 15)

async function chooseCities(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.tab()
}

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Continue' }))

test('the form asks when to travel and for how long', () => {
  render(<SearchScreen onSearch={() => {}} today={today} />)

  expect(screen.getByRole('group', { name: 'When do you want to travel?' })).toBeInTheDocument()
  expect(screen.getByRole('radio', { name: 'Any time in a month' })).toBeChecked()
  expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('2026-12')
  expect(screen.getByRole('combobox', { name: 'How long is the trip?' })).toHaveValue('2')
})

test('the trip length goes from 1 to 7 nights', () => {
  render(<SearchScreen onSearch={() => {}} today={today} />)

  const options = screen
    .getAllByRole('option', { name: /night/ })
    .map((option) => option.textContent)

  expect(options).toEqual([
    '1 night',
    '2 nights',
    '3 nights',
    '4 nights',
    '5 nights',
    '6 nights',
    '7 nights',
  ])
})

test('a month and a trip length are sent with the cities', async () => {
  const user = userEvent.setup()
  const onSearch = vi.fn()
  render(<SearchScreen onSearch={onSearch} today={today} />)

  await chooseCities(user)
  await user.selectOptions(screen.getByRole('combobox', { name: 'Month' }), 'January 2027')
  await user.selectOptions(screen.getByRole('combobox', { name: 'How long is the trip?' }), '5')
  await submit(user)

  expect(onSearch.mock.calls[0][0].dates).toEqual({
    when: { kind: 'month', month: '2027-01' },
    nights: 5,
  })
})

test('choosing two dates swaps the month list for two date fields', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} today={today} />)

  await user.click(screen.getByRole('radio', { name: 'Between two dates' }))

  expect(screen.queryByRole('combobox', { name: 'Month' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('Earliest day to leave')).toBeInTheDocument()
  expect(screen.getByLabelText('Latest day to come back')).toBeInTheDocument()
})

test('a date range is sent with the cities', async () => {
  const user = userEvent.setup()
  const onSearch = vi.fn()
  render(<SearchScreen onSearch={onSearch} today={today} />)

  await chooseCities(user)
  await user.click(screen.getByRole('radio', { name: 'Between two dates' }))
  await user.type(screen.getByLabelText('Earliest day to leave'), '2027-01-10')
  await user.type(screen.getByLabelText('Latest day to come back'), '2027-01-20')
  await submit(user)

  expect(onSearch.mock.calls[0][0].dates).toEqual({
    when: { kind: 'range', from: '2027-01-10', until: '2027-01-20' },
    nights: 2,
  })
})

test('empty date fields give an error, move the focus and search nothing', async () => {
  const user = userEvent.setup()
  const onSearch = vi.fn()
  render(<SearchScreen onSearch={onSearch} today={today} />)

  await chooseCities(user)
  await user.click(screen.getByRole('radio', { name: 'Between two dates' }))
  await submit(user)

  expect(screen.getByRole('alert')).toHaveTextContent('Enter the earliest day you can leave.')
  expect(screen.getByLabelText('Earliest day to leave')).toHaveFocus()
  expect(onSearch).not.toHaveBeenCalled()
})

test('a trip longer than the dates says so as soon as both dates are filled in', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} today={today} />)

  await user.click(screen.getByRole('radio', { name: 'Between two dates' }))
  await user.type(screen.getByLabelText('Earliest day to leave'), '2027-01-10')
  await user.type(screen.getByLabelText('Latest day to come back'), '2027-01-11')

  expect(screen.getByRole('alert')).toHaveTextContent('too short for 2 nights')
  expect(screen.getByLabelText('Latest day to come back')).toBeInvalid()
  expect(screen.getByLabelText('Earliest day to leave')).toBeValid()
})

test('the error goes away when the trip is made shorter', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} today={today} />)

  await user.click(screen.getByRole('radio', { name: 'Between two dates' }))
  await user.type(screen.getByLabelText('Earliest day to leave'), '2027-01-10')
  await user.type(screen.getByLabelText('Latest day to come back'), '2027-01-11')
  await user.selectOptions(screen.getByRole('combobox', { name: 'How long is the trip?' }), '1')

  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('the focus goes to the cities before the dates when both have problems', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} today={today} />)

  await user.click(screen.getByRole('radio', { name: 'Between two dates' }))
  await submit(user)

  expect(screen.getByRole('combobox', { name: 'Your home city' })).toHaveFocus()
})
