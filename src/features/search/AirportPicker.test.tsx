import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import SearchScreen from './SearchScreen.tsx'

async function chooseEindhoven(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('combobox', { name: 'Your home city' }), 'Eindhoven')
  await user.tab()
  await user.click(screen.getByText(/Airports for Eindhoven/))
}

const checkbox = (name: RegExp | string) => screen.getByRole('checkbox', { name })

test('a city starts with its own airport ticked and shows it in the summary', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await chooseEindhoven(user)

  expect(screen.getByText('Airports for Eindhoven: EIN (change)')).toBeInTheDocument()
  expect(checkbox('Eindhoven Airport (EIN)')).toBeChecked()
})

test('airports near the city are suggested with their distance and are not ticked', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await chooseEindhoven(user)

  expect(checkbox(/Amsterdam Airport Schiphol \(AMS\), suggested, \d+ km away/)).not.toBeChecked()
  expect(checkbox(/Brussels Airport \(BRU\), suggested, \d+ km away/)).not.toBeChecked()
})

test('ticking suggested airports sends all ticked airports with the trip', async () => {
  const user = userEvent.setup()
  const onSearch = vi.fn()
  render(<SearchScreen onSearch={onSearch} />)

  await chooseEindhoven(user)
  await user.click(checkbox(/Amsterdam Airport Schiphol/))
  await user.click(checkbox(/Brussels Airport \(BRU\)/))
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.keyboard('{Enter}')

  expect(screen.getByText('Airports for Eindhoven: EIN, BRU, AMS (change)')).toBeInTheDocument()
  const trip = onSearch.mock.calls[0][0]
  expect(trip.from.airports.map((airport: { code: string }) => airport.code)).toEqual([
    'EIN',
    'BRU',
    'AMS',
  ])
})

test('any airport can be added and is ticked', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await chooseEindhoven(user)
  const add = screen.getByRole('combobox', { name: 'Add another airport for Eindhoven' })
  await user.type(add, 'Riga Inter')
  await user.click(screen.getByRole('option', { name: 'Riga International Airport (RIX)' }))

  expect(checkbox(/Riga International Airport \(RIX\), added by you/)).toBeChecked()
  expect(add).toHaveValue('')
  expect(screen.getByText('Airports for Eindhoven: EIN, RIX (change)')).toBeInTheDocument()
})

test('adding an airport that is already suggested ticks it and does not list it twice', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await chooseEindhoven(user)
  await user.type(
    screen.getByRole('combobox', { name: 'Add another airport for Eindhoven' }),
    'Amsterdam Airport Schiphol',
  )
  await user.keyboard('{Enter}')

  expect(screen.getAllByRole('checkbox', { name: /Amsterdam Airport Schiphol/ })).toHaveLength(1)
  expect(checkbox(/Amsterdam Airport Schiphol/)).toBeChecked()
})

test('unticking every airport gives an error and blocks the search', async () => {
  const user = userEvent.setup()
  const onSearch = vi.fn()
  render(<SearchScreen onSearch={onSearch} />)

  await chooseEindhoven(user)
  await user.click(checkbox('Eindhoven Airport (EIN)'))
  await user.type(screen.getByRole('combobox', { name: 'The other person’s home city' }), 'Riga')
  await user.keyboard('{Enter}')

  expect(screen.getByRole('alert')).toHaveTextContent('Pick at least one airport for Eindhoven.')
  expect(onSearch).not.toHaveBeenCalled()
})

test('a railway station is never offered as an airport', async () => {
  const user = userEvent.setup()
  render(<SearchScreen onSearch={() => {}} />)

  await chooseEindhoven(user)
  await user.type(
    screen.getByRole('combobox', { name: 'Add another airport for Eindhoven' }),
    'Eindhoven Railway',
  )

  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
})
